// @vitest-environment node
// The endpoint on an imported fixture: what is live, from the schedule's cached rows and CDN-cacheable
// for ten seconds; every refusal is the same 404, which no cache keeps.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { importedDb, TOURNAMENT_ID } from '@/features/stats/testing/imported';
import { matches, tournaments } from '@/platform/db';
import type { TestDb } from '@/platform/db/testing';

const state = vi.hoisted(() => ({ db: null as unknown, names: [] as string[] }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
// Next's data cache does not run outside a Next server: this one stores nothing and records what is cached.
vi.mock('next/cache', () => ({
  unstable_cache: (cb: () => Promise<unknown>, key: string[]) => { state.names.push(key[1]); return cb; },
  revalidateTag: () => {},
}));

const { GET } = await import('./route');

const PDL = TOURNAMENT_ID['pdl-s2'];
let t: TestDb;
beforeAll(async () => {
  t = await importedDb(['pdl-s2']);
  state.db = t.db;
}, 120_000);
afterAll(() => t.close());

const call = (tournamentId: string) => GET(new Request(`https://x.test/api/v1/live?${new URLSearchParams({ tournamentId }).toString()}`));

describe('GET /api/v1/live', () => {
  it('says that nothing is live, then which match is, with its score', async () => {
    expect(await (await call(PDL)).json()).toMatchObject({ matches: [] });
    const [row] = await t.db.select().from(matches).where(eq(matches.status, 'completed')).orderBy(matches.id).limit(1);
    await t.db.update(matches).set({ status: 'live', scoreA: 1, scoreB: 0, winnerTeamId: null, completedAt: null }).where(eq(matches.id, row.id));
    state.names = [];
    const res = await call(PDL);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=10, stale-while-revalidate=0');
    const { matches: live } = await res.json();
    expect(live).toMatchObject([{ id: row.slug, teams: [{ score: 1 }, { score: 0 }], game: 2, bestOf: row.bestOf }]);
    // Both reads go through the data cache, so asking often reads no database.
    expect(state.names).toHaveLength(2);
    expect(state.names).toContain('schedule.list');
  });

  it('refuses a missing or malformed id', async () => {
    expect((await GET(new Request('https://x.test/api/v1/live'))).status).toBe(400);
    expect((await call('a/b')).status).toBe(400);
  });

  it('answers a draft and an unknown tournament with the same 404', async () => {
    const unknown = await call('nope');
    await t.db.update(tournaments).set({ status: 'draft' }).where(eq(tournaments.id, PDL));
    const draft = await call(PDL);
    await t.db.update(tournaments).set({ status: 'active' }).where(eq(tournaments.id, PDL));
    for (const res of [unknown, draft]) {
      expect(res.status).toBe(404);
      expect(res.headers.get('Cache-Control')).toBe('no-store');
    }
    // Only the id asked for is repeated.
    for (const [res, id] of [[unknown, 'nope'], [draft, PDL]] as const) expect(await res.json()).toEqual({ error: { code: 'not_found', params: { kind: 'tournament', id } } });
  });
});
