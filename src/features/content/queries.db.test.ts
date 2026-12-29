// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { players, prizes, teamMembers, teams } from '@/platform/db';
import { slugify } from '@/platform/text';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { buildSeed, insertWorld, type SeedWorld } from '../../../scripts/seed';
import { CONTEST_READS, listPrizes, listRules, loadContest, PRIZE_READS, RULEBOOK_READS } from './queries';

describe('the reads of the content feature', () => {
  let t: TestDb;
  let world: SeedWorld;
  beforeAll(async () => {
    t = await createTestDb();
    world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), phases: { 'seed-grupy': 'finished' }, facts: ['prizes'] });
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('count their statements, whatever the size', async () => {
    const run = vi.spyOn(t.client, 'query');
    await listPrizes(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(PRIZE_READS);
    run.mockClear();
    await loadContest(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(CONTEST_READS);
    run.mockClear();
    await listRules(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(RULEBOOK_READS);
  });

  it('leave out a prize the organizer hides', async () => {
    const shown = await listPrizes(t.db, 'seed-grupy');
    expect(shown.length).toBeGreaterThan(5);
    expect(shown.map((x) => x.category)).not.toContain('Niespodzianka');
  });

  it('keep a named winner without a name, and tell a team thrown out from one knocked out', async () => {
    const id = 'seed-grupy';
    const steam = '76561202999999999';
    const before = await loadContest(t.db, id);
    // The finished seed has teams that lost their way out: they may still have won a prize.
    expect(before.outOfPlay.length).toBeGreaterThan(0);
    expect(before.thrownOut).toEqual([]);
    const banned = before.teams.find((x) => !before.outOfPlay.includes(x.id))!.id;
    const status = (value: 'banned' | 'verified') => t.db.update(teams).set({ status: value }).where(and(eq(teams.tournamentId, id), eq(teams.id, banned)));
    await t.db.insert(players).values({ steamId64: steam, nickname: null });
    await t.db.update(prizes).set({ winnerSteamId64: steam }).where(and(eq(prizes.tournamentId, id), eq(prizes.id, 'kills')));
    await status('banned');
    expect((await listPrizes(t.db, id)).find((x) => x.id === 'kills')?.winnerPlayer).toEqual({ id: steam, name: null, teamId: null, avatarUrl: null });
    const after = await loadContest(t.db, id);
    expect(after.thrownOut).toEqual([banned]);
    expect(new Set(after.outOfPlay)).toEqual(new Set([...before.outOfPlay, banned]));
    await status('verified');
  });

  it('name the teams and the players who are in one now as the addresses of Drużyny do', async () => {
    const id = 'seed-grupy';
    const [one] = await t.db.select().from(teamMembers).where(and(eq(teamMembers.tournamentId, id), eq(teamMembers.kind, 'player'))).limit(1);
    const key = `${one.teamId}:${one.steamId64}`;
    const before = await loadContest(t.db, id);
    expect(before.teams.every((x) => x.slug === slugify(x.name))).toBe(true);
    expect(before.players[key]).toBe(slugify(one.nickname));
    const left = (at: Date | null) => t.db.update(teamMembers).set({ leftAt: at, leftReason: at ? 'removed' : null }).where(and(eq(teamMembers.tournamentId, id), eq(teamMembers.id, one.id)));
    await left(new Date('2026-11-01T00:00:00Z'));
    expect((await loadContest(t.db, id)).players).toEqual(Object.fromEntries(Object.entries(before.players).filter(([k]) => k !== key)));
    await left(null);
  });

  it('read nothing of another tournament', async () => {
    expect(await listPrizes(t.db, 'seed-liga')).toEqual([]);
    const { teams: own, contest } = await loadContest(t.db, 'seed-liga');
    expect(own.some((x) => world.teams.find((w) => w.id === x.id)?.tournamentId !== 'seed-liga')).toBe(false);
    expect(contest.finished).toBe(false);
  });
});
