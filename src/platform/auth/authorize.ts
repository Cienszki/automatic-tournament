// `authorize(actor, action, scope, db)`: the one permission check (ADR-06). It reads the actor's
// roles in the scope from the membership rows (never from the token, whose claims go stale), then
// asks the table in permissions.ts. Commands call it inside their transaction, before any write.
//
// Order of answers: an anonymous caller is `Unauthenticated`; a scope that does not exist (an
// unknown tournament, or a team id from another tournament) is `NotFound`; a known actor without a
// role that allows the action is `Forbidden`.

import { and, eq } from 'drizzle-orm';
import { Forbidden, NotFound, Unauthenticated } from '@/platform/errors/app-errors';
import {
  organizationMembers, organizations, scoped, teams, tournamentMembers, tournaments, users, type Db,
} from '@/platform/db';
import type { Actor } from './actor';
import { can, PERMISSIONS, type Action, type Role, type Scope } from './permissions';

export interface Authorization {
  roles: ReadonlySet<Role>;
  /** The organization the scope belongs to, for the audit row; null for the platform and a user. */
  organizationId: string | null;
  /** The tournament the scope belongs to; null outside tournaments. */
  tournamentId: string | null;
}

type UserActor = Extract<Actor, { kind: 'user' }>;

const ORGANIZATION_ROLE: Record<string, Role> = { owner: 'organizationOwner', admin: 'organizationAdmin' };
const TOURNAMENT_ROLE: Record<string, Role> = { admin: 'tournamentAdmin', referee: 'referee', caster: 'caster' };

function addRole(roles: Set<Role>, map: Record<string, Role>, stored: string | null | undefined): void {
  const role = stored ? map[stored] : undefined;
  if (role) roles.add(role);
}

async function platformRoles(db: Db, userId: string, roles: Set<Role>): Promise<void> {
  const [row] = await db.select({ platformRole: users.platformRole }).from(users).where(eq(users.id, userId));
  if (row?.platformRole === 'admin') roles.add('platformAdmin');
}

async function organizationRoles(db: Db, userId: string, organizationId: string, roles: Set<Role>): Promise<void> {
  const [row] = await db
    .select({ id: organizations.id, role: organizationMembers.role, platformRole: users.platformRole })
    .from(organizations)
    .leftJoin(organizationMembers, and(eq(organizationMembers.organizationId, organizations.id), eq(organizationMembers.userId, userId)))
    .leftJoin(users, eq(users.id, userId))
    .where(eq(organizations.id, organizationId));
  if (!row) throw new NotFound('organization', { id: organizationId });
  if (row.platformRole === 'admin') roles.add('platformAdmin');
  addRole(roles, ORGANIZATION_ROLE, row.role);
}

/** The tournament's organization, the user's roles in both, and the captaincy for a team scope. */
async function tournamentRoles(db: Db, userId: string | null, scope: Extract<Scope, { tournamentId: string }>, roles: Set<Role>) {
  const [row] = await db
    .select({ organizationId: tournaments.organizationId, role: organizationMembers.role, platformRole: users.platformRole })
    .from(tournaments)
    .leftJoin(organizationMembers, and(
      eq(organizationMembers.organizationId, tournaments.organizationId),
      eq(organizationMembers.userId, userId ?? ''),
    ))
    .leftJoin(users, eq(users.id, userId ?? ''))
    .where(eq(tournaments.id, scope.tournamentId));
  if (!row) throw new NotFound('tournament', { id: scope.tournamentId });
  const t = scoped(db, scope.tournamentId);
  if (scope.kind === 'team') {
    const [team] = await t.select({ captainUserId: teams.captainUserId }).from(teams, eq(teams.id, scope.teamId));
    if (!team) throw new NotFound('team', { id: scope.teamId });
    if (userId && team.captainUserId === userId) roles.add('captain');
  }
  if (!userId) return row.organizationId;
  if (row.platformRole === 'admin') roles.add('platformAdmin');
  addRole(roles, ORGANIZATION_ROLE, row.role);
  const members = await t.select({ role: tournamentMembers.role }).from(tournamentMembers, eq(tournamentMembers.userId, userId));
  for (const member of members) addRole(roles, TOURNAMENT_ROLE, member.role);
  return row.organizationId;
}

/**
 * The roles an actor holds in a scope, and whom the scope belongs to. Throws `NotFound` when the
 * scope does not exist, for every kind of actor, so a machine cannot act on an unknown tournament.
 */
export async function loadRoles(db: Db, actor: Exclude<Actor, { kind: 'anonymous' }>, scope: Scope): Promise<Authorization> {
  const roles = new Set<Role>();
  const user: UserActor | null = actor.kind === 'user' ? actor : null;
  if (actor.kind === 'system' && actor.name === 'ops') roles.add('ops');
  if (user) roles.add('signedIn');
  switch (scope.kind) {
    case 'platform':
      if (user) await platformRoles(db, user.userId, roles);
      return { roles, organizationId: null, tournamentId: null };
    case 'user':
      if (user) await platformRoles(db, user.userId, roles);
      if (user?.userId === scope.userId) roles.add('self');
      return { roles, organizationId: null, tournamentId: null };
    case 'organization':
      if (user) await organizationRoles(db, user.userId, scope.organizationId, roles);
      else await organizationRoles(db, '', scope.organizationId, roles);
      return { roles, organizationId: scope.organizationId, tournamentId: null };
    case 'tournament':
    case 'team': {
      const organizationId = await tournamentRoles(db, user?.userId ?? null, scope, roles);
      return { roles, organizationId, tournamentId: scope.tournamentId };
    }
  }
}

export async function authorize(actor: Actor, action: Action, scope: Scope, db: Db): Promise<Authorization> {
  const needed = PERMISSIONS[action].scope;
  if (needed !== scope.kind) throw new Error(`authorize: ${action} is checked in a ${needed} scope, not a ${scope.kind} scope`);
  if (actor.kind === 'anonymous') throw new Unauthenticated('missing');
  const result = await loadRoles(db, actor, scope);
  if (!can(result.roles, action)) throw new Forbidden(action);
  return result;
}
