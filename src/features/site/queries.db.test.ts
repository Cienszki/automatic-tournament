// @vitest-environment node
// The frame's reads on a database: who the visitor is in a tournament (their team by captaincy or by
// their linked Steam account on its roster, caster, staff), only ever in that tournament; and the
// search index's rows, with a fixed number of statements whatever the size of the tournament.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as s from '@/platform/db/schema';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { aMatch, aMember, aPlayer, aStage, aTeam, aUser } from '../../../scripts/seed';
import { listTeamSlugs, readSearchRows, readVisitorPlaces, SEARCH_READS, VISITOR_READS } from './queries';

const STEAM = '76561198000000001';
const GONE = '76561198000000002';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
  await t.db.insert(s.users).values([aUser({ id: 'member' }), aUser({ id: 'left' })]);
  await t.db.insert(s.players).values([aPlayer({ steamId64: STEAM }), aPlayer({ steamId64: GONE })]);
  await t.db.insert(s.userLinks).values([
    { provider: 'steam', externalId: STEAM, userId: 'member' },
    { provider: 'steam', externalId: GONE, userId: 'left' },
  ]);
  await t.db.insert(s.teamMembers).values([
    aMember('t-one', { id: 'm1', teamId: 'team-b', nickname: 'Członek', steamId64: STEAM }),
    aMember('t-one', { id: 'm2', teamId: 'team-b', nickname: 'Odszedł', steamId64: GONE, leftAt: new Date('2026-10-01T00:00:00Z') }),
    aMember('t-one', { id: 'm3', teamId: 'team-a', nickname: 'Trener', kind: 'coach' }),
  ]);
  await t.db.insert(s.teams).values(aTeam('t-one', { id: 'team-r', name: 'Odrzucona', status: 'rejected' }));
  await t.db.insert(s.stages).values(aStage('t-one', { id: 'swiss', kind: 'swiss' }));
  await t.db.insert(s.matches).values([
    aMatch('t-one', { id: 'r1', stageId: 'swiss', round: 1, teamAId: 'team-a', teamBId: 'team-b', status: 'completed', scoreA: 2, scoreB: 1, scheduledAt: new Date('2026-11-20T18:00:00Z') }),
    aMatch('t-one', { id: 'r2', stageId: 'swiss', round: 2, teamAId: 'team-a', teamBId: 'team-b' }),
  ]);
  await t.db.insert(s.ruleSections).values([
    { tournamentId: 't-one', id: 'kary', position: 2, title: 'Kary' },
    { tournamentId: 't-one', id: 'zapisy', position: 1, title: 'Zapisy' },
  ]);
});
afterAll(() => t.close());

async function statements(call: () => Promise<unknown>): Promise<number> {
  const spy = vi.spyOn(t.client, 'query');
  try {
    await call();
    return spy.mock.calls.length;
  } finally {
    spy.mockRestore();
  }
}

describe('the teams of the site map', () => {
  it('lists the teams of every public tournament by their names in addresses, in one statement', async () => {
    let slugs = new Map<string, string[]>();
    expect(await statements(async () => { slugs = await listTeamSlugs(t.db); })).toBe(1);
    // Without the rejected sign-up.
    expect(slugs.get('t-one')).toEqual(['druzyna-a', 'druzyna-b']);
    expect(slugs.get('t-two')).toHaveLength(1);
  });
});

describe("the visitor's places in a tournament", () => {
  it.each([
    ['captain-a', { team: { id: 'team-a', name: 'Drużyna A', slug: 'druzyna-a', rival: null, captain: true, asked: [] }, caster: false, staff: false, steamId: null }],
    ['member', { team: { id: 'team-b', name: 'Drużyna B', slug: 'druzyna-b', rival: null, captain: false, asked: [] }, caster: false, staff: false, steamId: STEAM }],
    ['left', { team: null, caster: false, staff: false, steamId: GONE }],
    ['caster', { team: null, caster: true, staff: false, steamId: null }],
    ['referee', { team: null, caster: false, staff: false, steamId: null }],
    ['t-admin', { team: null, caster: false, staff: true, steamId: null }],
    ['org-owner', { team: null, caster: false, staff: true, steamId: null }],
    ['org-admin', { team: null, caster: false, staff: true, steamId: null }],
    ['platform-admin', { team: null, caster: false, staff: true, steamId: null }],
    ['nobody', { team: null, caster: false, staff: false, steamId: null }],
  ] as const)('%s', async (userId, places) => {
    expect(await readVisitorPlaces(t.db, 't-one', userId)).toEqual(places);
  });

  it('never gives a team, a caster or the staff of another tournament', async () => {
    expect(await readVisitorPlaces(t.db, 't-one', 'captain-x')).toMatchObject({ team: null });
    expect(await readVisitorPlaces(t.db, 't-two', 'member')).toMatchObject({ team: null });
    expect(await readVisitorPlaces(t.db, 't-two', 'caster')).toMatchObject({ caster: false });
    expect(await readVisitorPlaces(t.db, 't-other', 'org-owner')).toMatchObject({ staff: false });
  });

  it('tells a captain, and nobody else, which rivals proposed a time and wait for the answer', async () => {
    const [soon, late] = [new Date('2026-12-01T18:00:00Z'), new Date('2026-12-08T18:00:00Z')];
    await t.db.insert(s.matches).values([
      aMatch('t-one', { id: 'r3', stageId: 'swiss', round: 3, teamAId: 'team-b', teamBId: 'team-a' }), aMatch('t-one', { id: 'r4', stageId: 'swiss', round: 4, teamAId: 'team-a', teamBId: 'team-r' }),
      aMatch('t-one', { id: 'r5', stageId: 'swiss', round: 5, teamAId: 'team-b', teamBId: 'team-r' }),
    ]);
    const ask = (matchId: string, teamId: string, proposedAt = soon, status: 'pending' | 'rejected' = 'pending') => ({ tournamentId: 't-one', id: `${matchId}-${teamId}-${status}`, matchId, teamId, proposedAt, status });
    await t.db.insert(s.rescheduleRequests).values([
      ask('r2', 'team-b', late), ask('r3', 'team-b', soon, 'rejected'), ask('r4', 'team-r'), ask('r5', 'team-r'), ask('r3', 'team-a'),
    ]);
    const asked = async (user: string) => (await readVisitorPlaces(t.db, 't-one', user)).team?.asked;
    expect(await asked('captain-a')).toEqual(['team-r', 'team-b']);
    expect(await asked('member')).toEqual([]);
    expect(await asked('nobody')).toBeUndefined();
  });

  it('reads at most its statement ceiling', async () => {
    for (const user of ['captain-a', 'member', 'nobody']) expect(await statements(() => readVisitorPlaces(t.db, 't-one', user))).toBeLessThanOrEqual(VISITOR_READS);
  });
});

describe('the search index rows', () => {
  it("hold the tournament's teams (not the rejected), its players without coaches or leavers, and its rules", async () => {
    const rows = await readSearchRows(t.db, 't-one');
    expect(rows.teams.map((x) => [x.id, x.slug])).toEqual([['team-a', 'druzyna-a'], ['team-b', 'druzyna-b']]);
    expect(rows.players).toEqual([{ teamId: 'team-b', slug: 'czlonek', name: 'Członek' }]);
    expect(rows.rules).toEqual([{ id: 'zapisy', title: 'Zapisy' }, { id: 'kary', title: 'Kary' }]);
    expect(JSON.parse(JSON.stringify(rows))).toEqual(rows);
  });

  it('hold nothing of another tournament', async () => {
    const rows = await readSearchRows(t.db, 't-two');
    expect(rows.teams.map((x) => x.id)).toEqual(['team-x']);
    expect(rows.rules).toEqual([]);
  });

  it('run the same number of statements whatever the size', async () => {
    expect(await statements(() => readSearchRows(t.db, 't-one'))).toBe(SEARCH_READS);
    expect(await statements(() => readSearchRows(t.db, 'nope'))).toBe(SEARCH_READS);
  });
});
