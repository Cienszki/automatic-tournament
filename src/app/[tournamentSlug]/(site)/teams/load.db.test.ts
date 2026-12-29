// @vitest-environment node
// Unpublishing a tournament takes its public reads down at once: after its status goes back to
// draft and the command invalidates what `tagsForChange(id, 'status')` names (the tournament's own
// tag only), the data path of every moved page answers not-found, and the stats dataset and the match
// details answer like an unknown tournament. Runs the production modules on PGlite, with Next's data
// cache replaced by a tag-aware fake (Next's own runs only inside a Next server).
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FakeDataCache } from '@/platform/cache/testing';
import { matches, stages, teams, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';

const state = vi.hoisted(() => ({ db: null as unknown, cache: null as unknown }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
vi.mock('@/platform/cache', async () => {
  const actual = await vi.importActual<typeof import('@/platform/cache')>('@/platform/cache');
  const { fakeDataCache } = await vi.importActual<typeof import('@/platform/cache/testing')>('@/platform/cache/testing');
  const cache = fakeDataCache();
  state.cache = cache;
  return { ...actual, cachedQuery: cache.cachedQuery, invalidate: cache.invalidate };
});
// React's per-request cache exists only inside Next's server; the loader is the same without it.
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));
vi.mock('../../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const { tagsForChange } = await import('@/platform/cache/changes');
const { insertPermissionWorld } = await import('@/platform/auth/testing');
const { getCachedDataset } = await import('@/features/stats/queries');
const { loadSchedule } = await import('../schedule/load');
const { loadMatch } = await import('../matches/load');
const { loadTeamsPage } = await import('./load');
const { teamSectionHref } = await import('./team-address');
const { aMatch, aStage } = await import('../../../../../scripts/seed');

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  state.db = t.db;
  await insertPermissionWorld(t.db);
  await t.db.insert(stages).values(aStage('t-one', { id: 'groups', kind: 'round_robin' }));
  await t.db.insert(matches).values(aMatch('t-one', { id: 'm1', stageId: 'groups', round: 1, teamAId: 'team-a', teamBId: 'team-b', scheduledAt: new Date('2026-11-20T18:00:00Z') }));
});
afterAll(() => t.close());

const cache = () => state.cache as FakeDataCache;
const setStatus = (status: 'draft' | 'active') => t.db.update(tournaments).set({ status }).where(eq(tournaments.id, 't-one'));

/** What every public read of t-one answers: each page's data, the team's address, and the two API reads. */
const publicReads = async () => ({
  teams: await loadTeamsPage('t-one'),
  schedule: await loadSchedule('t-one'),
  team: await teamSectionHref('t-one', 'team-a'),
  dataset: await getCachedDataset('t-one'),
  match: await loadMatch('t-one', 'm1'),
});

describe('unpublishing a tournament', () => {
  it('takes every public read down once the status change is invalidated, and publishing brings it back', async () => {
    const before = await publicReads();
    expect(before.teams?.frame.id).toBe('t-one');
    expect(before.teams?.teams.map((team) => team.name)).toEqual(['Drużyna A', 'Drużyna B']);
    expect(before.schedule?.view.season.matches.map((m) => m.id)).toEqual(['m1']);
    expect(before.team).toBe('/t-one/teams?team=team-a');
    expect(before.dataset).not.toBeNull();
    expect(before.match?.m.id).toBe('m1');

    await setStatus('draft');
    try {
      // Cached, the old answers stand until the command's invalidation.
      expect(Object.values(await publicReads())).not.toContain(null);
      cache().invalidate(tagsForChange('t-one', 'status'));
      expect(Object.values(await publicReads())).toEqual([null, null, null, null, null]);
    } finally {
      await setStatus('active');
      cache().invalidate(tagsForChange('t-one', 'status'));
    }
    expect(Object.values(await publicReads())).not.toContain(null);
  });

  it('answers not-found for a slug that cannot be a tournament or names none', async () => {
    for (const slug of ['Not A Slug', 'no-such']) {
      expect(await loadTeamsPage(slug)).toBeNull();
      expect(await loadSchedule(slug)).toBeNull();
      expect(await teamSectionHref(slug, 'team-a')).toBeNull();
    }
  });
});

describe('a team’s address', () => {
  it('leads only to a team of its own tournament', async () => {
    expect(await teamSectionHref('t-one', 'team-x')).toBeNull();
    expect(await teamSectionHref('t-one', 'nope')).toBeNull();
    expect(await teamSectionHref('t-one', '../admin')).toBeNull();
    expect(await teamSectionHref('t-two', 'team-x')).toBe('/t-two/teams?team=team-x');
  });

  it('leads nowhere once the team is gone', async () => {
    await t.db.insert(teams).values({ tournamentId: 't-two', id: 'brief', name: 'Krótka' });
    expect(await teamSectionHref('t-two', 'brief')).not.toBeNull();
    await t.db.delete(teams).where(eq(teams.id, 'brief'));
    cache().invalidate(tagsForChange('t-two', 'teams'));
    expect(await teamSectionHref('t-two', 'brief')).toBeNull();
  });
});

describe('a change of one kind of data', () => {
  it('refreshes the schedule, the team list and the match when a result is recorded', async () => {
    expect((await loadTeamsPage('t-one'))!.teams.every((x) => x.form.length === 0)).toBe(true);
    await t.db.update(matches).set({ status: 'completed', scoreA: 2, scoreB: 0 }).where(eq(matches.id, 'm1'));
    cache().invalidate(tagsForChange('t-one', 'results'));
    expect((await loadTeamsPage('t-one'))!.teams.map((x) => x.form)).toEqual([['W'], ['L']]);
    expect((await loadSchedule('t-one'))!.view.season.byId.get('m1')).toMatchObject({ status: 'done', scoreA: 2, winnerId: 'team-a' });
    expect((await loadMatch('t-one', 'm1'))!.window.m).toMatchObject({ status: 'done', scoreA: 2 });
    expect(await loadMatch('t-one', 'm2')).toBeNull();
  });
});
