// @vitest-environment node
// The endpoint on an imported fixture: one match's details through the data cache, CDN-cacheable;
// every refusal is the same 404, which no cache keeps.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readMatchDetail } from '@/features/schedule/queries';
import { importedDb, TOURNAMENT_ID } from '@/features/stats/testing/imported';
import { matches, tournaments } from '@/platform/db';
import type { TestDb } from '@/platform/db/testing';

const state = vi.hoisted(() => ({ db: null as unknown, entries: [] as { key: string[]; tags: string[]; revalidate: unknown }[] }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
// Next's data cache does not run outside a Next server: this one stores nothing and records its keys.
vi.mock('next/cache', () => ({
  unstable_cache: (cb: () => Promise<unknown>, key: string[], options: { tags: string[]; revalidate: unknown }) => {
    state.entries.push({ key, tags: options.tags, revalidate: options.revalidate });
    return cb;
  },
  revalidateTag: () => {},
}));

const { GET } = await import('./route');

const PDL = TOURNAMENT_ID['pdl-s2'];
let t: TestDb;
let matchId: string;
beforeAll(async () => {
  t = await importedDb(['pdl-s2']);
  state.db = t.db;
  [{ id: matchId }] = await t.db.select({ id: matches.id }).from(matches).where(eq(matches.status, 'completed')).orderBy(matches.id).limit(1);
}, 120_000);
afterAll(() => t.close());

const call = (tournamentId: string, id: string) =>
  GET(new Request(`https://x.test/api/v1/matches/detail?${new URLSearchParams({ tournamentId, matchId: id }).toString()}`));

describe('GET /api/v1/matches/detail', () => {
  it('serves the match, for the CDN to keep a minute', async () => {
    const res = await call(PDL, matchId);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=60, stale-while-revalidate=0');
    expect(await res.json()).toEqual(await readMatchDetail(t.db, PDL, matchId));
    expect(state.entries.at(-1)).toEqual({
      key: ['v1', 'schedule.matchDetail', JSON.stringify([PDL, matchId])], tags: [`t:${PDL}`, `t:${PDL}:matches`, `t:${PDL}:teams`, `t:${PDL}:stats`], revalidate: 86_400,
    });
  });

  it('refuses a missing or malformed id', async () => {
    expect((await GET(new Request('https://x.test/api/v1/matches/detail'))).status).toBe(400);
    expect((await call(PDL, 'a b')).status).toBe(400);
    expect((await call('a/b', matchId)).status).toBe(400);
  });

  it('answers a draft, an unknown tournament and a match of another tournament with the same 404', async () => {
    const unknown = await call('nope', matchId);
    const answers = [unknown, await call(PDL, 'nope')];
    await t.db.update(tournaments).set({ status: 'draft' }).where(eq(tournaments.id, PDL));
    try {
      answers.push(await call(PDL, matchId));
    } finally {
      await t.db.update(tournaments).set({ status: 'active' }).where(eq(tournaments.id, PDL));
    }
    for (const res of answers) {
      expect(res.status).toBe(404);
      expect(res.headers.get('Cache-Control')).toBe('no-store');
    }
    expect(await answers[2].json()).toEqual(await unknown.json());
  });
});
