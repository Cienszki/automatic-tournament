// @vitest-environment node
// The tournament layout's data path (`getPublicTournamentShell`) on PGlite, with Next's data cache
// replaced by a tag-aware fake: how many statements a cache miss costs, and that a draft is never
// served. The production modules run as they are; only the cache and the database handle are fakes.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

const { tagsForChange } = await import('@/platform/cache/changes');
const { insertPermissionWorld } = await import('@/platform/auth/testing');
const { getPublicTournamentShell } = await import('./queries');

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  state.db = t.db;
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

const cache = () => state.cache as FakeDataCache;
const setStatus = (status: 'draft' | 'active') => t.db.update(tournaments).set({ status }).where(eq(tournaments.id, 't-one'));

/** Statements the call runs. */
async function statements(call: () => Promise<unknown>): Promise<number> {
  const spy = vi.spyOn(t.client, 'query');
  try {
    await call();
    return spy.mock.calls.length;
  } finally {
    spy.mockRestore();
  }
}

describe('the tournament layout on a cache miss', () => {
  beforeEach(() => cache().invalidate(['slug:t-one', 't:t-one']));

  it('runs two statements cold, one after the tournament changed, none when warm', async () => {
    expect(await statements(() => getPublicTournamentShell('t-one'))).toBe(2);
    expect(await statements(() => getPublicTournamentShell('t-one'))).toBe(0);
    // A theme, status or format change invalidates the tournament's tag; the slug stays cached.
    cache().invalidate(tagsForChange('t-one', 'theme'));
    expect(await statements(() => getPublicTournamentShell('t-one'))).toBe(1);
  });

  it('looks up an unknown slug once per request and stores nothing for it', async () => {
    expect(await statements(() => getPublicTournamentShell('no-such'))).toBe(1);
    expect(await statements(() => getPublicTournamentShell('no-such'))).toBe(1);
    expect(await statements(() => getPublicTournamentShell('Not A Slug'))).toBe(0);
  });
});

describe('draft access', () => {
  it('never serves a draft: it disappears as soon as its status change is invalidated', async () => {
    expect((await getPublicTournamentShell('t-one'))?.id).toBe('t-one');
    await setStatus('draft');
    try {
      cache().invalidate(tagsForChange('t-one', 'status'));
      expect(await getPublicTournamentShell('t-one')).toBeNull();
    } finally {
      await setStatus('active');
      cache().invalidate(tagsForChange('t-one', 'status'));
    }
    expect((await getPublicTournamentShell('t-one'))?.id).toBe('t-one');
  });

  it('does not serve a tournament under a slug it no longer has', async () => {
    expect((await getPublicTournamentShell('t-one'))?.id).toBe('t-one');
    await t.client.query(`update app.tournaments set slug = 't-renamed' where id = 't-one'`);
    try {
      // The rename invalidates the tournament; the old slug's own cache entry still names the id.
      cache().invalidate(tagsForChange('t-one', 'settings'));
      expect(await getPublicTournamentShell('t-one')).toBeNull();
    } finally {
      await t.client.query(`update app.tournaments set slug = 't-one' where id = 't-one'`);
      cache().invalidate(tagsForChange('t-one', 'settings'));
    }
  });

  it('does not serve a tournament created as a draft', async () => {
    await t.client.query(`insert into app.tournaments (id, organization_id, slug, name, format_preset, status, theme, presentation, settings, features)
      select 't-draft', organization_id, 't-draft', name, format_preset, 'draft', theme, presentation, settings, features from app.tournaments where id = 't-one'`);
    expect(await getPublicTournamentShell('t-draft')).toBeNull();
  });
});
