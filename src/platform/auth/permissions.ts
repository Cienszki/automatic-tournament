// The role-to-action table of ADR-06, in one place. A command names one action; `authorize` finds
// which roles the actor holds in the command's scope and asks `can`. S2 may rename or split roles
// and actions; the mechanism stays.
//
// Roles and where they are stored:
//   platformAdmin       users.platform_role = 'admin'; may do everything
//   organizationOwner   organization_members.role = 'owner' (the tournament's organization)
//   organizationAdmin   organization_members.role = 'admin'
//   tournamentAdmin     tournament_members.role = 'admin': everything inside that tournament except
//                       its admins and its deletion
//   referee             tournament_members.role = 'referee': matches, results, stand-ins, schedule
//   caster              tournament_members.role = 'caster': caster tools
//   captain             teams.captain_user_id: own roster, reschedule and stand-in requests
//   signedIn            any signed-in user
//   self                the signed-in user the scope names (own profile, own cards)
//   ops                 the platform's machine credential (platform/ops): caches and probes only

export const ROLES = [
  'platformAdmin', 'organizationOwner', 'organizationAdmin', 'tournamentAdmin', 'referee', 'caster', 'captain',
  'signedIn', 'self', 'ops',
] as const;
export type Role = (typeof ROLES)[number];

export type Scope =
  | { kind: 'platform' }
  | { kind: 'organization'; organizationId: string }
  | { kind: 'tournament'; tournamentId: string }
  | { kind: 'team'; tournamentId: string; teamId: string }
  | { kind: 'user'; userId: string };
export type ScopeKind = Scope['kind'];

interface Permission {
  /** The kind of scope the action is checked in. A team scope also carries its tournament's roles. */
  scope: ScopeKind;
  /** Roles that may do it, besides `platformAdmin`, who may do everything. */
  roles: readonly Role[];
}

const ORGANIZATION = ['organizationOwner', 'organizationAdmin'] as const;
const TOURNAMENT_STAFF = [...ORGANIZATION, 'tournamentAdmin'] as const;
const MATCH_STAFF = [...TOURNAMENT_STAFF, 'referee'] as const;

export const PERMISSIONS = {
  // The platform.
  'platform.manageOrganizations': { scope: 'platform', roles: [] },
  'platform.manageBotAccounts': { scope: 'platform', roles: [] },
  'ops.probeDatabase': { scope: 'platform', roles: ['ops'] },

  // An organization.
  'organization.manageBilling': { scope: 'organization', roles: ['organizationOwner'] },
  'organization.manageDomains': { scope: 'organization', roles: ['organizationOwner'] },
  'organization.manageMembers': { scope: 'organization', roles: ['organizationOwner'] },
  'organization.createTournament': { scope: 'organization', roles: ORGANIZATION },

  // A tournament.
  'tournament.delete': { scope: 'tournament', roles: ['organizationOwner'] },
  'tournament.manageAdmins': { scope: 'tournament', roles: ORGANIZATION },
  'tournament.edit': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'tournament.editTheme': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'tournament.editFormat': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'tournament.publish': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'tournament.manageStaff': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'team.manage': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'content.edit': { scope: 'tournament', roles: TOURNAMENT_STAFF },
  'match.schedule': { scope: 'tournament', roles: MATCH_STAFF },
  'match.setResult': { scope: 'tournament', roles: MATCH_STAFF },
  'caster.useTools': { scope: 'tournament', roles: [...TOURNAMENT_STAFF, 'caster'] },
  'fantasy.saveLineup': { scope: 'tournament', roles: ['signedIn'] },
  'pickem.savePicks': { scope: 'tournament', roles: ['signedIn'] },
  /** The frame's per-person places: the visitor's own team and roles in the tournament (features/site). */
  'site.viewOwnPlaces': { scope: 'tournament', roles: ['signedIn'] },
  'cache.invalidate': { scope: 'tournament', roles: ['ops'] },

  // A team: its captain, and the tournament's staff on the captain's behalf.
  'team.editRoster': { scope: 'team', roles: [...TOURNAMENT_STAFF, 'captain'] },
  'team.requestReschedule': { scope: 'team', roles: [...TOURNAMENT_STAFF, 'captain'] },
  'team.requestStandin': { scope: 'team', roles: [...TOURNAMENT_STAFF, 'captain'] },
  /** Approving or refusing a request of the other team: its captain, or the match staff. */
  'standin.decide': { scope: 'team', roles: [...MATCH_STAFF, 'captain'] },
  'reschedule.decide': { scope: 'team', roles: [...MATCH_STAFF, 'captain'] },

  // A person's own things.
  'profile.edit': { scope: 'user', roles: ['self'] },
  'cards.play': { scope: 'user', roles: ['self'] },
} as const satisfies Record<string, Permission>;

export type Action = keyof typeof PERMISSIONS;
export const ACTIONS = Object.keys(PERMISSIONS) as Action[];

export function isAction(value: string): value is Action {
  return Object.prototype.hasOwnProperty.call(PERMISSIONS, value);
}

/** The kind of scope an action is checked in. */
export const scopeKindOf = (action: Action): ScopeKind => PERMISSIONS[action].scope;

/** Whether holding these roles allows the action. */
export function can(roles: ReadonlySet<Role>, action: Action): boolean {
  if (roles.has('platformAdmin')) return true;
  const allowed: readonly Role[] = PERMISSIONS[action].roles;
  return allowed.some((role) => roles.has(role));
}
