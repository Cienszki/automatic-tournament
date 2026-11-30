// @vitest-environment node
// The cached tenancy lookups on PGlite and a tag-aware fake of Next's data cache. Above all:
// unpublishing a tournament (status back to draft) and invalidating what `tagsForChange(id,
// 'status')` names takes it down by slug and by hostname at once, although neither the slug's nor
// the hostname's own tag was invalidated.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { tagsForChange } from '@/platform/cache/changes';
import { fakeDataCache } from '@/platform/cache/testing';
import { domains, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { createTenancy } from './cached';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
  await t.db.insert(domains).values({ hostname: 'liga.example.com', tournamentId: 't-one', status: 'verified' });
});
afterAll(() => t.close());

const setStatus = (id: string, status: 'draft' | 'active') => t.db.update(tournaments).set({ status }).where(eq(tournaments.id, id));

describe('cached tenancy lookups', () => {
  it('finds a public tournament by slug and by its domain, from the cache the second time', async () => {
    const cache = fakeDataCache();
    const tenancy = createTenancy(cache.cachedQuery, () => t.db);
    expect(await tenancy.getTournamentBySlug('t-one')).toEqual({ id: 't-one', slug: 't-one' });
    expect(await tenancy.getTournamentByHost('Liga.Example.com:443')).toEqual({ id: 't-one', slug: 't-one' });
    expect(await tenancy.resolveTournamentSlug('t-one')).toBe('t-one');
    const misses = cache.misses();
    await tenancy.getTournamentBySlug('t-one');
    expect(cache.misses()).toBe(misses);
  });

  it('takes an unpublished tournament down by slug and by host once its status change is invalidated', async () => {
    const cache = fakeDataCache();
    const tenancy = createTenancy(cache.cachedQuery, () => t.db);
    await tenancy.getTournamentBySlug('t-one');
    await tenancy.getTournamentByHost('liga.example.com');
    await setStatus('t-one', 'draft');
    try {
      cache.invalidate(tagsForChange('t-one', 'status'));
      expect(cache.invalidated).toEqual(['t:t-one']);
      expect(await tenancy.getTournamentBySlug('t-one')).toBeNull();
      expect(await tenancy.resolveTournamentSlug('t-one')).toBeNull();
      expect(await tenancy.getTournamentByHost('liga.example.com')).toBeNull();
      await setStatus('t-one', 'active');
      cache.invalidate(tagsForChange('t-one', 'status'));
      expect(await tenancy.getTournamentBySlug('t-one')).toEqual({ id: 't-one', slug: 't-one' });
    } finally {
      await setStatus('t-one', 'active');
    }
  });

  it('does not store a miss, so a made-up slug or host never fills the cache', async () => {
    const cache = fakeDataCache();
    const tenancy = createTenancy(cache.cachedQuery, () => t.db);
    expect(await tenancy.getTournamentBySlug('nope')).toBeNull();
    expect(await tenancy.getTournamentBySlug('nope')).toBeNull();
    expect(await tenancy.getTournamentByHost('nope.example.com')).toBeNull();
    expect(await tenancy.getTournamentByHost('bad host')).toBeNull();
    expect(cache.misses()).toBe(3);
  });
});
