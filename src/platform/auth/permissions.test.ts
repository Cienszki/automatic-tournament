import { describe, expect, it } from 'vitest';
import { ACTIONS, can, isAction, PERMISSIONS, ROLES, type Action, type Role } from './permissions';

// ADR-06's table, written out again by hand for every action: who besides a platform admin may do
// it. The implementation's table must agree with this one for every role and every action.
const ORG: Role[] = ['organizationOwner', 'organizationAdmin'];
const STAFF: Role[] = [...ORG, 'tournamentAdmin'];
const MATCHES: Role[] = [...STAFF, 'referee'];

const EXPECTED: Record<Action, Role[]> = {
  'platform.manageOrganizations': [],
  'platform.manageBotAccounts': [],
  'ops.probeDatabase': ['ops'],
  'organization.manageBilling': ['organizationOwner'],
  'organization.manageDomains': ['organizationOwner'],
  'organization.manageMembers': ['organizationOwner'],
  'organization.createTournament': ORG,
  'tournament.delete': ['organizationOwner'],
  'tournament.manageAdmins': ORG,
  'tournament.edit': STAFF,
  'tournament.editTheme': STAFF,
  'tournament.editFormat': STAFF,
  'tournament.publish': STAFF,
  'tournament.manageStaff': STAFF,
  'team.manage': STAFF,
  'content.edit': STAFF,
  'match.schedule': MATCHES,
  'match.setResult': MATCHES,
  'caster.useTools': [...STAFF, 'caster'],
  'fantasy.saveLineup': ['signedIn'],
  'pickem.savePicks': ['signedIn'],
  'site.viewOwnPlaces': ['signedIn'],
  'cache.invalidate': ['ops'],
  'team.editRoster': [...STAFF, 'captain'],
  'team.requestReschedule': [...STAFF, 'captain'],
  'team.requestStandin': [...STAFF, 'captain'],
  'standin.decide': [...MATCHES, 'captain'],
  'reschedule.decide': [...MATCHES, 'captain'],
  'profile.edit': ['self'],
  'cards.play': ['self'],
};

describe('can: the role-to-action table', () => {
  it('lists the same actions as the table above', () => {
    expect([...ACTIONS].sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  const cases = ACTIONS.flatMap((action) => ROLES.map((role) => ({ action, role })));
  it.each(cases)('$role → $action', ({ action, role }) => {
    const expected = role === 'platformAdmin' || EXPECTED[action].includes(role);
    expect(can(new Set([role]), action)).toBe(expected);
  });

  it('allows nothing without a role', () => {
    for (const action of ACTIONS) expect(can(new Set(), action)).toBe(false);
  });

  it('lets the machine credential only invalidate caches and read the probe', () => {
    expect(ACTIONS.filter((a) => can(new Set<Role>(['ops']), a)).sort()).toEqual(['cache.invalidate', 'ops.probeDatabase']);
  });

  it('gives each wider tournament role everything the narrower one has', () => {
    const chain: Role[] = ['organizationOwner', 'organizationAdmin', 'tournamentAdmin', 'referee'];
    for (const action of ACTIONS.filter((a) => PERMISSIONS[a].scope === 'tournament' || PERMISSIONS[a].scope === 'team')) {
      for (let i = 1; i < chain.length; i++) {
        if (can(new Set([chain[i]]), action)) expect(can(new Set([chain[i - 1]]), action), `${chain[i - 1]} ⊇ ${chain[i]} on ${action}`).toBe(true);
      }
    }
  });

  it('keeps a tournament admin away from its admins and its deletion', () => {
    expect(can(new Set<Role>(['tournamentAdmin']), 'tournament.manageAdmins')).toBe(false);
    expect(can(new Set<Role>(['tournamentAdmin']), 'tournament.delete')).toBe(false);
  });

  it('recognizes actions by name', () => {
    expect(isAction('match.setResult')).toBe(true);
    expect(isAction('match.delete_everything')).toBe(false);
    expect(isAction('toString')).toBe(false);
  });
});
