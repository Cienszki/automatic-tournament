// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { domains, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { aTournament } from '../../../scripts/seed';
import { insertPermissionWorld } from '@/platform/auth/testing';
import {
  findPublicTournamentId, findTournamentBySlug, findTournamentIdByHost, normalizeHostname, readTournamentState,
} from './lookups';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
  await t.db.insert(tournaments).values(aTournament({ id: 't-draft', organizationId: 'org-1', status: 'draft' }));
  await t.db.insert(domains).values([
    { hostname: 'liga.example.com', tournamentId: 't-one', status: 'verified' },
    { hostname: 'czeka.example.com', tournamentId: 't-two', status: 'pending' },
    { hostname: 'szkic.example.com', tournamentId: 't-draft', status: 'verified' },
    { hostname: 'org.example.com', organizationId: 'org-1', status: 'verified' },
  ]);
});
afterAll(() => t.close());

describe('tenancy lookups', () => {
  it('finds a public tournament by slug, and a draft only for commands', async () => {
    expect(await findPublicTournamentId(t.db, 't-one')).toBe('t-one');
    expect(await findPublicTournamentId(t.db, 't-draft')).toBeNull();
    expect(await findTournamentBySlug(t.db, 't-draft')).toEqual({ id: 't-draft', slug: 't-draft' });
    expect(await findTournamentBySlug(t.db, 'nope')).toBeNull();
  });

  it('finds the tournament a verified domain serves, whatever its status, and nothing for the rest', async () => {
    expect(await findTournamentIdByHost(t.db, 'liga.example.com')).toBe('t-one');
    expect(await findTournamentIdByHost(t.db, 'szkic.example.com')).toBe('t-draft');
    for (const host of ['czeka.example.com', 'org.example.com', 'nope.example.com']) {
      expect(await findTournamentIdByHost(t.db, host)).toBeNull();
    }
  });

  it('reads whether a tournament is public', async () => {
    expect(await readTournamentState(t.db, 't-one')).toEqual({ id: 't-one', slug: 't-one', isPublic: true });
    expect(await readTournamentState(t.db, 't-draft')).toEqual({ id: 't-draft', slug: 't-draft', isPublic: false });
    expect(await readTournamentState(t.db, 'nope')).toBeNull();
  });
});

describe('normalizeHostname', () => {
  it('lower-cases and drops the port and a trailing dot', () => {
    expect(normalizeHostname('Liga.Example.com:443')).toBe('liga.example.com');
    expect(normalizeHostname('liga.example.com.')).toBe('liga.example.com');
  });

  it('refuses what cannot be a hostname', () => {
    for (const host of ['', 'a b.com', '-x.com', 'x'.repeat(250), 'liga.example.com/teams']) expect(normalizeHostname(host)).toBeNull();
  });
});
