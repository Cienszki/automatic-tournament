// @vitest-environment node
// Unpublishing a tournament takes its public reads down at once: after its status goes back to
// draft and the command invalidates what `tagsForChange(id, 'status')` names (the tournament's own
// tag only), the data path of every moved page answers not-found, and the stats dataset and the match
// details answer like an unknown tournament. Runs the production modules on PGlite, with Next's data
// cache replaced by a tag-aware fake (Next's own runs only inside a Next server).
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FakeDataCache } from '@/platform/cache/testing';
import { matches, players, stages, teamMembers, teams, tournaments } from '@/platform/db';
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
// Next's own translations need its server; the words themselves are the messages'.
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await vi.importActual<typeof import('next-intl')>('next-intl');
  const messages = (await import('../../../../../messages/pl.json')).default;
  return { getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => createTranslator({ locale, messages, namespace: namespace as 'rounds' }) };
});
// React's per-request cache exists only inside Next's server; the loaders are the same without it.
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));
vi.mock('../../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const { tagsForChange } = await import('@/platform/cache/changes');
const { insertPermissionWorld } = await import('@/platform/auth/testing');
const { getCachedDataset } = await import('@/features/stats/queries');
const { loadSchedule } = await import('../schedule/load');
const { loadStats } = await import('../stats/load');
const { loadPrep } = await import('../prep/load');
const { loadMatch } = await import('../matches/load');
const { loadPlayer, loadReadable, loadTeam, loadTeamAddress, loadTeamsLayout } = await import('./load');
const { aMatch, aMember, aStage } = await import('../../../../../scripts/seed');

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  state.db = t.db;
  await insertPermissionWorld(t.db);
  await t.db.insert(players).values(['76561198000000001', '76561198000000002'].map((steamId64) => ({ steamId64 }))).onConflictDoNothing();
  await t.db.insert(teamMembers).values([
    aMember('t-one', { id: 'member-doge', teamId: 'team-a', nickname: 'Doge', steamId64: '76561198000000001' }),
    aMember('t-one', { id: 'member-gone', teamId: 'team-a', nickname: 'Kto Odszedł', steamId64: '76561198000000002', leftAt: new Date('2026-11-01T00:00:00Z'), leftReason: 'removed' }),
  ]);
  await t.db.insert(stages).values(aStage('t-one', { id: 'groups', kind: 'round_robin' }));
  await t.db.insert(matches).values(aMatch('t-one', { id: 'm1', stageId: 'groups', round: 1, teamAId: 'team-a', teamBId: 'team-b', scheduledAt: new Date('2026-11-20T18:00:00Z') }));
});
afterAll(() => t.close());

const cache = () => state.cache as FakeDataCache;
const setStatus = (status: 'draft' | 'active') => t.db.update(tournaments).set({ status }).where(eq(tournaments.id, 't-one'));

/** What every public read of t-one answers: each page's data, the team's address, and the two API reads. */
const publicReads = async () => ({
  teams: await loadTeamsLayout('t-one'),
  schedule: await loadSchedule('t-one'),
  team: await loadTeam('t-one', 'druzyna-a'),
  address: await loadTeamAddress('t-one', 'team-a'),
  player: await loadPlayer('t-one', 'druzyna-a', 'doge'),
  dataset: await getCachedDataset('t-one'),
  stats: await loadStats('t-one'),
  prep: await loadPrep('t-one'),
  match: await loadMatch('t-one', 'm1'),
});

describe('unpublishing a tournament', () => {
  it('takes every public read down once the status change is invalidated, and publishing brings it back', async () => {
    const before = await publicReads();
    expect(before.teams?.teams.map((team) => [team.name, team.slug])).toEqual([['Drużyna A', 'druzyna-a'], ['Drużyna B', 'druzyna-b']]);
    expect(before.team?.page.matches.next?.id).toBe('m1');
    expect(before.schedule?.view.season.matches.map((m) => m.id)).toEqual(['m1']);
    expect(before.address).toEqual({ moved: '/t-one/teams/druzyna-a' });
    expect(before.player).toMatchObject({ data: { page: { name: 'Doge' }, teamName: 'Drużyna A' }, href: '/t-one/teams/druzyna-a/players/doge' });
    expect(before.dataset).not.toBeNull();
    expect(before.match?.m.id).toBe('m1');
    expect(before.stats?.model).toBeNull();
    expect(before.prep?.context.teams.map((team) => [team.slug, team.players.map((p) => p.name)])).toEqual([['druzyna-a', ['Doge']]]);

    await setStatus('draft');
    try {
      // Cached, the old answers stand until the command's invalidation.
      expect(Object.values(await publicReads())).not.toContain(null);
      cache().invalidate(tagsForChange('t-one', 'status'));
      expect(Object.values(await publicReads())).toEqual(Array(9).fill(null));
    } finally {
      await setStatus('active');
      cache().invalidate(tagsForChange('t-one', 'status'));
    }
    expect(Object.values(await publicReads())).not.toContain(null);
  });

  it('answers not-found for a slug that cannot be a tournament or names none', async () => {
    for (const slug of ['Not A Slug', 'no-such']) {
      expect(await loadTeamsLayout(slug)).toBeNull();
      expect(await loadSchedule(slug)).toBeNull();
      expect(await loadStats(slug)).toBeNull();
      expect(await loadPrep(slug)).toBeNull();
      expect(await loadTeamAddress(slug, 'team-a')).toBeNull();
    }
  });
});

describe('the address of a team and of a player', () => {
  it('leads only to a team of its own tournament, from its id to its name', async () => {
    expect(await loadTeamAddress('t-one', 'druzyna-a')).toEqual({ data: { name: 'Drużyna A' }, href: '/t-one/teams/druzyna-a' });
    for (const wrong of ['team-x', 'nope', '../admin', '']) expect(await loadTeamAddress('t-one', wrong)).toBeNull();
    expect(await loadTeamAddress('t-two', 'team-x')).toMatchObject({ moved: expect.stringMatching(/^\/t-two\/teams\/[a-z0-9-]+$/) });
  });

  it('finds a player by their name, their old ids, and sends one who left to the team', async () => {
    const moved = { moved: '/t-one/teams/druzyna-a/players/doge' };
    expect(await loadPlayer('t-one', 'druzyna-a', 'member-doge')).toEqual(moved);
    expect(await loadPlayer('t-one', 'team-a', '76561198000000001')).toEqual(moved);
    expect(await loadPlayer('t-one', 'druzyna-a', 'kto-odszedl')).toEqual({ moved: '/t-one/teams/druzyna-a' });
    expect(await loadPlayer('t-one', 'druzyna-b', 'doge')).toBeNull();
    expect(await loadPlayer('t-one', 'druzyna-a', 'nobody')).toBeNull();
  });

  it('is found for the page of the old ids, whatever the address gives', async () => {
    for (const team of ['team-a', 'druzyna-a']) expect(await loadReadable('t-one', team)).toBe('/t-one/teams/druzyna-a');
    for (const player of ['member-doge', '76561198000000001', 'doge']) expect(await loadReadable('t-one', 'team-a', player)).toBe('/t-one/teams/druzyna-a/players/doge');
    expect(await loadReadable('t-one', 'team-a', 'member-gone')).toBe('/t-one/teams/druzyna-a');
    expect([await loadReadable('t-one', 'nope'), await loadReadable('t-one', 'team-a', 'nobody'), await loadReadable('no-such', 'team-a')]).toEqual([null, null, null]);
  });

  it('leads nowhere once the team is gone', async () => {
    await t.db.insert(teams).values({ tournamentId: 't-two', id: 'brief', name: 'Krótka' });
    cache().invalidate(tagsForChange('t-two', 'teams'));
    expect(await loadTeamAddress('t-two', 'krotka')).not.toBeNull();
    await t.db.delete(teams).where(eq(teams.id, 'brief'));
    cache().invalidate(tagsForChange('t-two', 'teams'));
    expect(await loadTeamAddress('t-two', 'krotka')).toBeNull();
  });
});

describe('a change of one kind of data', () => {
  it('refreshes the schedule, the team and the match when a result is recorded', async () => {
    expect((await loadTeam('t-one', 'druzyna-a'))!.page.matches.rest).toEqual([]);
    await t.db.update(matches).set({ status: 'completed', scoreA: 2, scoreB: 0 }).where(eq(matches.id, 'm1'));
    cache().invalidate(tagsForChange('t-one', 'results'));
    const lists = await Promise.all(['druzyna-a', 'druzyna-b'].map(async (slug) => (await loadTeam('t-one', slug))!.page.matches));
    expect(lists.map((l) => [l.next, l.rest.map((m) => [m.result, m.score])])).toEqual([[null, [['won', [2, 0]]]], [null, [['lost', [0, 2]]]]]);
    expect((await loadSchedule('t-one'))!.view.season.byId.get('m1')).toMatchObject({ status: 'done', scoreA: 2, winnerId: 'team-a' });
    expect((await loadMatch('t-one', 'm1'))!.window.m).toMatchObject({ status: 'done', scoreA: 2 });
    expect(await loadMatch('t-one', 'm2')).toBeNull();
  });
});
