// @vitest-environment node
import { and, eq, ne } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { matches, matchCasters, performances, rescheduleRequests, standinRequests, teamMembers, tournaments, users } from '@/platform/db';
import { aUser, buildSeed, insertWorld } from '../../../scripts/seed';
import { listSchedule, MATCH_DETAIL_READS, readMatchDetail, SCHEDULE_READS } from './queries';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertWorld(t.db, buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') }));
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

const aMatchOf = async (tournamentId: string, status: 'completed' | 'scheduled') => {
  const [row] = await t.db.select().from(matches)
    .where(and(eq(matches.tournamentId, tournamentId), eq(matches.status, status), ne(matches.teamAId, ''))).orderBy(matches.id).limit(1);
  return row;
};

describe('listSchedule', () => {
  it('reads every match, team and group of the tournament and nothing of another', async () => {
    const rows = await listSchedule(t.db, 'seed-liga');
    const own = await t.db.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, 'seed-liga'));
    expect(rows.matches.map((m) => m.id).sort()).toEqual(own.map((m) => m.id).sort());
    expect(rows.teams).toHaveLength(18);
    expect(rows.stages.map((s) => s.kind)).toEqual(['round_robin']);
    expect(new Set(rows.matches.map((m) => m.slug)).size).toBe(own.length);
    expect(rows.groups.map((g) => g.tier)).toEqual([...rows.groups].map((_, i) => i + 1));
  });

  it('names the bracket matches of a tournament with playoffs', async () => {
    const rows = await listSchedule(t.db, 'seed-grupy');
    expect(rows.stages.map((s) => s.kind)).toEqual(['round_robin', 'bracket']);
  });

  it('reads who casts a match, a new time nobody answered and the accepted stand-ins', async () => {
    const m = await aMatchOf('seed-grupy', 'scheduled');
    const own = { tournamentId: 'seed-grupy', matchId: m.id };
    await t.db.insert(users).values([aUser({ id: 'list-caster', nickname: ' Dzoszkuna ', streamUrl: 'javascript:alert(1)', email: 'hidden@example.test' })]);
    await t.db.insert(matchCasters).values({ ...own, userId: 'list-caster', isMain: true });
    const ask = { ...own, teamId: m.teamAId!, originalAt: m.scheduledAt };
    await t.db.insert(rescheduleRequests).values([
      { ...ask, id: 'p1', proposedAt: new Date('2026-11-25T19:00:00Z'), status: 'pending' },
      { ...ask, id: 'p0', proposedAt: new Date('2026-11-24T19:00:00Z'), status: 'rejected' },
    ]);
    const standin = { ...own, teamId: m.teamAId!, standinMmr: 4100 };
    await t.db.insert(standinRequests).values([
      { ...standin, id: 'l1', standinNickname: 'Wchodzi', status: 'approved' }, { ...standin, id: 'l2', standinNickname: 'Czeka', status: 'pending' },
    ]);
    const rows = await listSchedule(t.db, 'seed-grupy');
    expect(rows.casters).toEqual([{ matchId: m.id, name: 'Dzoszkuna', streamUrl: null, isMain: true }]);
    expect(rows.proposals).toEqual([{ matchId: m.id, teamId: m.teamAId, originalAt: m.scheduledAt?.toISOString() ?? null, proposedAt: '2026-11-25T19:00:00.000Z' }]);
    expect(rows.standins).toEqual([{ matchId: m.id, teamId: m.teamAId, nickname: 'Wchodzi' }]);
    expect(JSON.stringify(rows)).not.toMatch(/hidden@|4100/);
    expect((await listSchedule(t.db, 'seed-liga')).casters).toEqual([]);
  });

  it('is plain JSON and runs the same number of statements whatever the size', async () => {
    const rows = await listSchedule(t.db, 'seed-liga');
    expect(JSON.parse(JSON.stringify(rows))).toEqual(rows);
    expect(await statements(() => listSchedule(t.db, 'seed-liga'))).toBe(SCHEDULE_READS);
    expect(await statements(() => listSchedule(t.db, 'nope'))).toBe(SCHEDULE_READS);
  });
});

describe('readMatchDetail', () => {
  it('reads the games of a finished match with five players a side', async () => {
    const m = await aMatchOf('seed-liga', 'completed');
    const detail = (await readMatchDetail(t.db, 'seed-liga', m.id))!;
    expect(detail.games.length).toBeGreaterThanOrEqual(2);
    for (const g of detail.games) {
      expect([g.a.players.length, g.b.players.length]).toEqual([5, 5]);
      expect([m.teamAId, m.teamBId]).toContain(g.winnerTeamId);
      expect([...g.a.players, ...g.b.players].every((p) => p.nickname && p.heroId && p.role === 'registered')).toBe(true);
    }
    expect(Object.keys(detail.rosters).sort()).toEqual([m.teamAId, m.teamBId].sort());
    expect(JSON.parse(JSON.stringify(detail))).toEqual(detail);
  });

  it('reads the rosters, stand-ins and casters of a match to be played', async () => {
    const m = await aMatchOf('seed-liga', 'scheduled');
    const [replaced] = await t.db.select().from(teamMembers).where(and(eq(teamMembers.tournamentId, 'seed-liga'), eq(teamMembers.teamId, m.teamAId!), eq(teamMembers.position, 'mid')));
    const request = { tournamentId: 'seed-liga', matchId: m.id, teamId: m.teamAId!, replacedMemberId: replaced.id };
    await t.db.insert(standinRequests).values([
      { ...request, id: 'r1', standinNickname: 'Zastępca', standinMmr: 4100, gameNumbers: [2], status: 'approved' },
      { ...request, id: 'r2', standinNickname: 'Odwołany', status: 'appeal_approved' },
      { ...request, id: 'r3', standinNickname: 'Odrzucony', status: 'rejected' },
    ]);
    await t.db.insert(users).values([aUser({ id: 'caster-1', nickname: 'Komentator', streamUrl: 'https://twitch.tv/x', email: 'private@example.test' }), aUser({ id: 'caster-2', nickname: null, displayName: 'Jan Kowalski' })]);
    await t.db.insert(matchCasters).values([{ tournamentId: 'seed-liga', matchId: m.id, userId: 'caster-1', isMain: true }, { tournamentId: 'seed-liga', matchId: m.id, userId: 'caster-2' }]);
    const detail = (await readMatchDetail(t.db, 'seed-liga', m.id))!;
    expect(detail.rosters[m.teamAId!].slice(0, 5).map((p) => p.position)).toEqual(['carry', 'mid', 'offlane', 'soft_support', 'hard_support']);
    expect(detail.rosters[m.teamAId!].find((p) => p.position === 'mid')!.standins.map((s) => [s.nickname, s.games])).toEqual([['Odwołany', []], ['Zastępca', [2]]]);
    expect(detail.casters).toEqual([{ name: 'Komentator', avatarUrl: null, streamUrl: 'https://twitch.tv/x', main: true }, { name: null, avatarUrl: null, streamUrl: null, main: false }]);
    // A name from the account may be a real one: it never leaves the query.
    expect(JSON.stringify(detail)).not.toMatch(/private@example|Kowalski/);
    expect(detail.games).toEqual([]);
  });

  it('runs the same number of statements whatever the number of games, two for a match it does not find', async () => {
    const m = await aMatchOf('seed-liga', 'completed');
    const upcoming = await aMatchOf('seed-liga', 'scheduled');
    expect(await t.db.select().from(performances).where(eq(performances.tournamentId, 'seed-liga'))).not.toHaveLength(0);
    expect(await statements(() => readMatchDetail(t.db, 'seed-liga', m.id))).toBe(MATCH_DETAIL_READS);
    expect(await statements(() => readMatchDetail(t.db, 'seed-liga', upcoming.id))).toBe(MATCH_DETAIL_READS);
    expect(await statements(() => readMatchDetail(t.db, 'seed-liga', 'nope'))).toBe(2);
  });

  it('finds no match of another tournament, no cancelled one, and nothing of a draft', async () => {
    const m = await aMatchOf('seed-liga', 'completed');
    expect(await readMatchDetail(t.db, 'seed-swiss', m.id)).toBeNull();
    await t.db.update(matches).set({ status: 'void' }).where(and(eq(matches.tournamentId, 'seed-liga'), eq(matches.id, m.id)));
    expect(await readMatchDetail(t.db, 'seed-liga', m.id)).toBeNull();
    await t.db.update(matches).set({ status: 'completed' }).where(and(eq(matches.tournamentId, 'seed-liga'), eq(matches.id, m.id)));
    await t.db.update(tournaments).set({ status: 'draft' }).where(eq(tournaments.id, 'seed-liga'));
    expect(await readMatchDetail(t.db, 'seed-liga', m.id)).toBeNull();
    await t.db.update(tournaments).set({ status: 'active' }).where(eq(tournaments.id, 'seed-liga'));
    expect(await readMatchDetail(t.db, 'seed-liga', m.id)).not.toBeNull();
  });
});
