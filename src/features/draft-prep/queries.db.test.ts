// @vitest-environment node
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { matches, players, standinRequests, teamMembers } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { buildSeed, insertWorld } from '../../../scripts/seed';
import { readStandins, STANDIN_READS } from './queries';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertWorld(t.db, buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') }));
  await t.db.insert(players).values({ steamId64: '76561198000000077' }).onConflictDoNothing();
});
afterAll(() => t.close());

it('reads the accepted stand-ins and those who wait, of this tournament, without the reasons and names of others', async () => {
  await t.db.delete(standinRequests);
  const of = async (tournamentId: string) => {
    const [m] = await t.db.select().from(matches).where(and(eq(matches.tournamentId, tournamentId), eq(matches.status, 'scheduled')));
    const [replaced] = await t.db.select().from(teamMembers).where(and(eq(teamMembers.tournamentId, tournamentId), eq(teamMembers.teamId, m.teamAId!), eq(teamMembers.position, 'mid')));
    return { ask: { tournamentId, matchId: m.id, teamId: m.teamAId!, replacedMemberId: replaced.id }, replaced };
  };
  const { ask, replaced } = await of('seed-liga');
  const other = await of('seed-grupy');
  await t.db.insert(standinRequests).values([
    { ...ask, id: 'r1', standinNickname: 'Zgoda', standinSteamId64: '76561198000000077', gameNumbers: [2], status: 'approved', createdAt: new Date('2026-11-01') },
    { ...ask, id: 'r2', standinNickname: 'Odwołany', status: 'appeal_approved', createdAt: new Date('2026-11-02') },
    { ...ask, id: 'r3', standinNickname: 'Czeka', standinProfileUrl: 'https://steamcommunity.com/id/x', status: 'appeal_pending', appealNote: 'tajne', createdAt: new Date('2026-11-03') },
    { ...ask, id: 'r4', standinNickname: 'Odrzucony', status: 'rejected', rejectionReason: 'tajne' },
    { ...other.ask, id: 'r1', standinNickname: 'Inny turniej', status: 'approved' },
  ]);
  const spy = vi.spyOn(t.client, 'query');
  const rows = await readStandins(t.db, 'seed-liga');
  expect(spy).toHaveBeenCalledTimes(STANDIN_READS);
  spy.mockRestore();
  expect(rows.map((r) => [r.name, r.status, r.steamId64, r.games, r.replaces])).toEqual([
    ['Zgoda', 'approved', '76561198000000077', [2], replaced.steamId64], ['Odwołany', 'approved', null, [], replaced.steamId64], ['Czeka', 'pending', null, [], replaced.steamId64],
  ]);
  expect(JSON.stringify(rows)).not.toContain('tajne');
});
