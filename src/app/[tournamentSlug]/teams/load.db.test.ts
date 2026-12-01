// @vitest-environment node
// Unpublishing a tournament takes its public reads down at once: after its status goes back to
// draft and the command invalidates what `tagsForChange(id, 'status')` names (the tournament's own
// tag only), the teams page's data path answers not-found and the stats dataset answers like an
// unknown tournament. Runs the production modules on PGlite, with Next's data cache replaced by a
// tag-aware fake (Next's own runs only inside a Next server).
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FakeDataCache } from '@/platform/cache/testing';
import { tournaments } from '@/platform/db';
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
vi.mock('../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const { tagsForChange } = await import('@/platform/cache/changes');
const { insertPermissionWorld } = await import('@/platform/auth/testing');
const { getCachedDataset } = await import('@/features/stats/queries');
const { loadTeamsPage } = await import('./load');

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  state.db = t.db;
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

const cache = () => state.cache as FakeDataCache;
const setStatus = (status: 'draft' | 'active') => t.db.update(tournaments).set({ status }).where(eq(tournaments.id, 't-one'));

describe('unpublishing a tournament', () => {
  it('takes the teams page and the stats dataset down once the status change is invalidated', async () => {
    const page = await loadTeamsPage('t-one');
    expect(page?.frame.id).toBe('t-one');
    expect(page?.teams.map((team) => team.name)).toEqual(['Drużyna A', 'Drużyna B']);
    expect(await getCachedDataset('t-one')).not.toBeNull();

    await setStatus('draft');
    try {
      // Cached, the old answers stand until the command's invalidation.
      expect(await loadTeamsPage('t-one')).not.toBeNull();
      cache().invalidate(tagsForChange('t-one', 'status'));
      expect(await loadTeamsPage('t-one')).toBeNull();
      expect(await getCachedDataset('t-one')).toBeNull();
    } finally {
      await setStatus('active');
      cache().invalidate(tagsForChange('t-one', 'status'));
    }
    expect(await loadTeamsPage('t-one')).not.toBeNull();
  });

  it('answers not-found for a slug that cannot be a tournament or names none', async () => {
    expect(await loadTeamsPage('Not A Slug')).toBeNull();
    expect(await loadTeamsPage('no-such')).toBeNull();
  });
});
