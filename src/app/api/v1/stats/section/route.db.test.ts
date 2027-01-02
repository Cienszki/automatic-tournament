// @vitest-environment node
// What Statystyki's pages share, at its own address: the same data the layout gives them, kept for good
// under its version and under no other, by the browser that
// has it; a CDN lets go of it in minutes, because no tag takes a name off it when a tournament is unpublished.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { TestDb } from '@/platform/db/testing';
import type { SectionData } from '@/features/stats/components/section-data';

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
// Next's data cache does not run outside a Next server.
vi.mock('next/cache', () => ({ unstable_cache: (cb: () => Promise<unknown>) => cb, revalidateTag: () => {} }));
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));

const { importedDb } = await import('@/features/stats/testing/imported');
const { loadStats, sectionOf } = await import('@/app/[tournamentSlug]/(site)/stats/load');
const { shareSection } = await import('@/features/stats/section');
const { GET } = await import('./route');

let t: TestDb;
beforeAll(async () => { t = await importedDb(['pdl-s2']); state.db = t.db; }, 120_000);
afterAll(() => t.close());
const ask = (address: string) => GET(new Request(`https://x.test${address}`));

describe('GET /api/v1/stats/section', () => {
  it('answers the version the pages name, for good', async () => {
    const own = sectionOf((await loadStats('pdl-s2'))!);
    const res = await ask(shareSection('pdl-s2', own).href);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, s-maxage=300, immutable');
    const body = await res.json() as SectionData;
    expect(body).toEqual(JSON.parse(JSON.stringify(own)));
    expect(body.directory.people.length).toBeGreaterThan(40);
  });

  it('answers an older version with today’s data, which nothing keeps', async () => {
    const res = await ask('/api/v1/stats/section?tournament=pdl-s2&v=before');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect((await res.json() as SectionData).directory.people.length).toBeGreaterThan(40);
  });

  it.each(['?tournament=nobody', '?tournament=%2e%2e', ''])('refuses a tournament there is none of (%s)', async (query) => {
    const res = await ask(`/api/v1/stats/section${query}`);
    expect([res.status, res.headers.get('Cache-Control')]).toEqual([404, 'no-store']);
  });
});
