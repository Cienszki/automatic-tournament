// A small world for permission and command tests: two organizations, three tournaments, one person
// per role. Every name says what the row is for.
//
//   org-1  owner: org-owner, admin: org-admin
//     t-one    admin: t-admin, referee: referee, caster: caster; teams team-a (captain-a), team-b
//     t-two    teams team-x (captain-x)
//   org-2  owner: other-owner
//     t-other  teams team-o
//   platform admin: platform-admin; signed in with no role: nobody

import * as s from '@/platform/db/schema';
import type { Db } from '@/platform/db/types';
import { aTeam, aTournament, aUser, anOrganization } from '../../../scripts/seed';

export const WORLD_USERS = [
  'platform-admin', 'org-owner', 'org-admin', 't-admin', 'referee', 'caster', 'captain-a', 'captain-x', 'other-owner', 'nobody',
] as const;
export type WorldUser = (typeof WORLD_USERS)[number];

export async function insertPermissionWorld(db: Db): Promise<void> {
  await db.insert(s.users).values(WORLD_USERS.map((id) => aUser({ id, platformRole: id === 'platform-admin' ? 'admin' : null })));
  await db.insert(s.organizations).values([
    anOrganization({ id: 'org-1', slug: 'org-1', name: 'Organizacja 1' }),
    anOrganization({ id: 'org-2', slug: 'org-2', name: 'Organizacja 2' }),
  ]);
  await db.insert(s.organizationMembers).values([
    { organizationId: 'org-1', userId: 'org-owner', role: 'owner' },
    { organizationId: 'org-1', userId: 'org-admin', role: 'admin' },
    { organizationId: 'org-2', userId: 'other-owner', role: 'owner' },
  ]);
  await db.insert(s.tournaments).values([
    aTournament({ id: 't-one', organizationId: 'org-1' }),
    aTournament({ id: 't-two', organizationId: 'org-1' }),
    aTournament({ id: 't-other', organizationId: 'org-2' }),
  ]);
  await db.insert(s.tournamentMembers).values([
    { tournamentId: 't-one', userId: 't-admin', role: 'admin' },
    { tournamentId: 't-one', userId: 'referee', role: 'referee' },
    { tournamentId: 't-one', userId: 'caster', role: 'caster' },
  ]);
  await db.insert(s.teams).values([
    aTeam('t-one', { id: 'team-a', name: 'Drużyna A', captainUserId: 'captain-a' }),
    aTeam('t-one', { id: 'team-b', name: 'Drużyna B' }),
    aTeam('t-two', { id: 'team-x', name: 'Drużyna X', captainUserId: 'captain-x' }),
    aTeam('t-other', { id: 'team-o', name: 'Drużyna O' }),
  ]);
}
