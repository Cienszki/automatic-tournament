// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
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

  it('read nothing of another tournament', async () => {
    expect(await listPrizes(t.db, 'seed-liga')).toEqual([]);
    const { teams, contest } = await loadContest(t.db, 'seed-liga');
    expect(teams.some((x) => world.teams.find((w) => w.id === x.id)?.tournamentId !== 'seed-liga')).toBe(false);
    expect(contest.finished).toBe(false);
  });
});
