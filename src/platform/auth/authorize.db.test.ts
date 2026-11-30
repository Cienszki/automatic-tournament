// @vitest-environment node
// `authorize` against real membership rows: which roles each person holds in each scope, and the
// order of its answers (unauthenticated, not found, forbidden).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { AppError } from '@/platform/errors/app-errors';
import type { Actor } from './actor';
import { authorize, loadRoles } from './authorize';
import type { Action, Scope } from './permissions';
import { insertPermissionWorld, type WorldUser } from './testing';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

const user = (userId: WorldUser) => ({ kind: 'user', userId }) as const;
const TEAM_A: Scope = { kind: 'team', tournamentId: 't-one', teamId: 'team-a' };
const T_ONE: Scope = { kind: 'tournament', tournamentId: 't-one' };

async function roles(actor: Actor, scope: Scope): Promise<string[]> {
  if (actor.kind === 'anonymous') throw new Error('not for anonymous');
  return [...(await loadRoles(t.db, actor, scope)).roles].sort();
}

async function answer(actor: Actor, action: Action, scope: Scope): Promise<string> {
  try {
    await authorize(actor, action, scope, t.db);
    return 'allowed';
  } catch (error) {
    if (error instanceof AppError) return error.code;
    throw error;
  }
}

describe('loadRoles', () => {
  it.each([
    ['platform-admin', ['platformAdmin', 'signedIn']],
    ['org-owner', ['organizationOwner', 'signedIn']],
    ['org-admin', ['organizationAdmin', 'signedIn']],
    ['t-admin', ['signedIn', 'tournamentAdmin']],
    ['referee', ['referee', 'signedIn']],
    ['caster', ['caster', 'signedIn']],
    ['captain-a', ['captain', 'signedIn']],
    ['captain-x', ['signedIn']],
    ['other-owner', ['signedIn']],
    ['nobody', ['signedIn']],
  ] as const)('reads the roles of %s in team A of t-one from the rows', async (who, expected) => {
    expect(await roles(user(who), TEAM_A)).toEqual(expected);
  });

  it('gives tournament roles only in that tournament', async () => {
    expect(await roles(user('t-admin'), { kind: 'tournament', tournamentId: 't-two' })).toEqual(['signedIn']);
    expect(await roles(user('org-owner'), { kind: 'tournament', tournamentId: 't-two' })).toEqual(['organizationOwner', 'signedIn']);
    expect(await roles(user('org-owner'), { kind: 'tournament', tournamentId: 't-other' })).toEqual(['signedIn']);
  });

  it('names the organization and tournament the scope belongs to', async () => {
    const result = await loadRoles(t.db, user('nobody'), TEAM_A);
    expect([result.organizationId, result.tournamentId]).toEqual(['org-1', 't-one']);
  });

  it('gives the machine credential its one role, after checking the tournament exists', async () => {
    expect(await roles({ kind: 'system', name: 'ops' }, T_ONE)).toEqual(['ops']);
  });

  it('knows a person\'s own scope', async () => {
    expect(await roles(user('nobody'), { kind: 'user', userId: 'nobody' })).toEqual(['self', 'signedIn']);
    expect(await roles(user('nobody'), { kind: 'user', userId: 'captain-a' })).toEqual(['signedIn']);
  });

  it('reads organization roles in an organization scope', async () => {
    expect(await roles(user('org-admin'), { kind: 'organization', organizationId: 'org-1' })).toEqual(['organizationAdmin', 'signedIn']);
    expect(await roles(user('org-admin'), { kind: 'organization', organizationId: 'org-2' })).toEqual(['signedIn']);
  });
});

describe('authorize', () => {
  it('allows a role the table allows and refuses the rest', async () => {
    expect(await answer(user('referee'), 'match.setResult', T_ONE)).toBe('allowed');
    expect(await answer(user('caster'), 'match.setResult', T_ONE)).toBe('forbidden');
    expect(await answer(user('captain-a'), 'team.editRoster', TEAM_A)).toBe('allowed');
    expect(await answer(user('captain-x'), 'team.editRoster', TEAM_A)).toBe('forbidden');
    expect(await answer(user('platform-admin'), 'tournament.delete', T_ONE)).toBe('allowed');
    expect(await answer(user('other-owner'), 'tournament.delete', T_ONE)).toBe('forbidden');
  });

  it('asks an anonymous caller to sign in before reading anything', async () => {
    expect(await answer({ kind: 'anonymous' }, 'match.setResult', { kind: 'tournament', tournamentId: 'no-such' })).toBe('unauthenticated');
  });

  it('does not find a team id from another tournament, even for its own captain', async () => {
    const elsewhere: Scope = { kind: 'team', tournamentId: 't-one', teamId: 'team-x' };
    expect(await answer(user('captain-x'), 'team.editRoster', elsewhere)).toBe('not_found');
    expect(await answer(user('platform-admin'), 'team.editRoster', elsewhere)).toBe('not_found');
  });

  it('does not find an unknown tournament or organization', async () => {
    expect(await answer(user('platform-admin'), 'tournament.edit', { kind: 'tournament', tournamentId: 'no-such' })).toBe('not_found');
    expect(await answer({ kind: 'system', name: 'ops' }, 'cache.invalidate', { kind: 'tournament', tournamentId: 'no-such' })).toBe('not_found');
    expect(await answer(user('org-owner'), 'organization.manageMembers', { kind: 'organization', organizationId: 'no-such' })).toBe('not_found');
  });

  it('refuses a scope of the wrong kind as a programming error', async () => {
    await expect(authorize(user('platform-admin'), 'team.editRoster', T_ONE, t.db)).rejects.toThrow(/team scope/);
  });

  it('keeps the machine credential to its two actions', async () => {
    const ops: Actor = { kind: 'system', name: 'ops' };
    expect(await answer(ops, 'cache.invalidate', T_ONE)).toBe('allowed');
    expect(await answer(ops, 'ops.probeDatabase', { kind: 'platform' })).toBe('allowed');
    expect(await answer(ops, 'tournament.edit', T_ONE)).toBe('forbidden');
  });
});
