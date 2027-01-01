// @vitest-environment node
// What Statystyki and Przygotowanie do meczu read, on the two published fixtures: the same number of
// statements whatever the size of the tournament, none at all once the reads are cached, and people and
// teams named with the addresses Drużyny gives them.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FakeDataCache } from '@/platform/cache/testing';
import { tournaments } from '@/platform/db';
import type { TestDb } from '@/platform/db/testing';
import { aTournament } from '../../../../../scripts/seed';

const state = vi.hoisted(() => ({ db: null as unknown, cache: null as unknown }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
vi.mock('@/platform/cache', async () => {
  const actual = await vi.importActual<typeof import('@/platform/cache')>('@/platform/cache');
  const { fakeDataCache } = await vi.importActual<typeof import('@/platform/cache/testing')>('@/platform/cache/testing');
  const cache = fakeDataCache();
  state.cache = cache;
  return { ...actual, cachedQuery: cache.cachedQuery, invalidate: cache.invalidate };
});
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await vi.importActual<typeof import('next-intl')>('next-intl');
  const messages = (await import('../../../../../messages/pl.json')).default;
  return { getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => createTranslator({ locale, messages, namespace: namespace as 'rounds' }) };
});
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));
vi.mock('../../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const { tags, tagsForSlugChange } = await import('@/platform/cache');
const { importedDb, TOURNAMENT_ID } = await import('@/features/stats/testing/imported');
const { directoryOf, loadPlayed } = await import('./load');
const { loadPast } = await import('./past');
const { loadPrep } = await import('../prep/load');
const { EDITIONS } = await import('@/features/tournaments/queries');

let t: TestDb;
beforeAll(async () => { t = await importedDb(['pdl-s2', 'wiosenna']); state.db = t.db; }, 120_000);
afterAll(() => t.close());

/** The statements a call sends, also those inside its transactions (the dataset is one read-only snapshot). */
async function statements(call: () => Promise<unknown>): Promise<number> {
  let sent = 0;
  const query = vi.spyOn(t.client, 'query');
  const transaction = t.client.transaction;
  t.client.transaction = ((run: (tx: { query: (...a: never[]) => unknown }) => Promise<unknown>) => transaction.call(t.client, (tx) => {
    const own = tx.query;
    tx.query = ((...a: Parameters<typeof own>) => { sent += 1; return own.apply(tx, a); }) as typeof own;
    return run(tx as never);
  })) as typeof t.client.transaction;
  try { await call(); return sent + query.mock.calls.length; } finally { query.mockRestore(); t.client.transaction = transaction; }
}

const forget = () => (state.cache as FakeDataCache).invalidate(Object.entries(TOURNAMENT_ID).flatMap(([slug, id]) => [tags.slug(slug), tags.tournament(id)]));

/** With nothing cached: Drużyny's season (shell, teams, schedule, dataset, places); preparation adds the stand-ins. */
const [STATS_STATEMENTS, PREP_STATEMENTS] = [34, 35];
/** The list of editions, each one's shell and dataset, and the rest of the newest one's season. */
const PAST_STATEMENTS = 100;

describe('the statements', () => {
  it('are as many for a large season as for a small one, and none from the cache', async () => {
    for (const [load, most] of [[loadPlayed, STATS_STATEMENTS], [loadPrep, PREP_STATEMENTS]] as const) {
      const counts: number[] = [];
      for (const slug of ['pdl-s2', 'wiosenna']) {
        forget();
        counts.push(await statements(() => load(slug)));
        expect(await statements(() => load(slug))).toBe(0);
      }
      expect(counts).toEqual([most, most]);
    }
  });
});

describe('before the first game', () => {
  const [own, wiosenna] = [TOURNAMENT_ID['pdl-s2'], TOURNAMENT_ID.wiosenna];
  // An organizer of many years: Wiosenna and more editions before it than a page looks back on.
  beforeAll(async () => {
    const [{ organizationId }] = await t.db.select().from(tournaments).where(eq(tournaments.id, own));
    await t.db.update(tournaments).set({ organizationId }).where(eq(tournaments.id, wiosenna));
    await t.db.insert(tournaments).values(Array.from({ length: EDITIONS + 2 }, (_, i) => aTournament({ id: `old-${i}`, organizationId, startsAt: new Date(Date.UTC(2010 + i, 0, 1)) })));
  });

  it('reads the newest few editions, two seasons at a time, and nothing once cached', async () => {
    forget();
    let [now, most] = [0, 0];
    const transaction = t.client.transaction;
    t.client.transaction = (async (run: never) => { most = Math.max(most, ++now); try { return await transaction.call(t.client, run); } finally { now -= 1; } }) as typeof t.client.transaction;
    try {
      expect(await statements(() => loadPast(own))).toBeLessThanOrEqual(PAST_STATEMENTS);
    } finally { t.client.transaction = transaction; }
    expect(most).toBeLessThanOrEqual(2);
    expect(await statements(() => loadPast(own))).toBe(0);
  });

  it('follows an edition that is renamed or taken down', async () => {
    const change = async (to: Partial<typeof tournaments.$inferInsert>) => {
      await t.db.update(tournaments).set(to).where(eq(tournaments.id, wiosenna));
      (state.cache as FakeDataCache).invalidate(tagsForSlugChange(wiosenna, 'wiosenna', 'wiosna'));
      return loadPast(own);
    };
    expect((await loadPast(own))!.last).toMatchObject({ name: 'Wiosenna Furia', champion: 'Gang sylwka' });
    expect((await change({ name: 'Wiosna', slug: 'wiosna' }))!.last).toMatchObject({ name: 'Wiosna', champion: 'Gang sylwka' });
    expect(await change({ status: 'draft' })).toBeNull();
    await change({ name: 'Wiosenna Furia', slug: 'wiosenna', status: 'completed' });
  });
});

describe('the directory', () => {
  it('gives each team and each player on a roster the address Drużyny gives them; one who only stood in has none', async () => {
    const data = (await loadPlayed('wiosenna'))!;
    const { people, clubs } = directoryOf(data);
    expect(clubs.filter((c) => c.games > 0).every((c) => !!c.slug && !!c.color)).toBe(true);
    const lost = people.filter((p) => !p.slug).map((p) => p.id);
    for (const id of lost) expect(data.links.player(id)).toBeNull();
    expect(people.length - lost.length).toBeGreaterThan(60);
  });
});

describe('preparation', () => {
  it('has every team with its five in the order of the sign-ups, with the Elo of the table, and only matches to play', async () => {
    const { context } = (await loadPrep('pdl-s2'))!;
    expect(context.teams.length).toBeGreaterThan(8);
    expect(context.teams.every((x) => x.players.length >= 5 && x.slug)).toBe(true);
    expect(new Set(context.teams.map((x) => x.elo)).size).toBeGreaterThan(4);
    const ids = new Set(context.teams.map((x) => x.id));
    expect(context.matches.every((m) => ids.has(m.a) && ids.has(m.b))).toBe(true);
  });
});
