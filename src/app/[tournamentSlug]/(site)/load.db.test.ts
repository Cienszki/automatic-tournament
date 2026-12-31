// @vitest-environment node
// What Start reads, from the database to the page's data, on the seed: a fixed number of statements, nothing
// that depends on the clock, one or two prizes on the page itself, and a member's part for their team only.
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { listPrizesOnStart } from '@/features/content/queries';
import { readWinnerPicks } from '@/features/start/queries';
import { tags } from '@/platform/cache';
import type { FakeDataCache } from '@/platform/cache/testing';
import { pickemPicks, prizes, teamMembers, tournaments, users } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { buildSeed, insertWorld, type SeedWorld } from '../../../../scripts/seed';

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
  const messages = (await import('../../../../messages/pl.json')).default;
  return { getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => createTranslator({ locale, messages, namespace: namespace as 'rounds' }) };
});
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));
vi.mock('../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const { loadMember, loadStart } = await import('./load');

/** The tournament, the schedule, the tables, the teams, the statistics, the prizes and the picks. */
const MOST_STATEMENTS = 40;

let t: TestDb;
let world: SeedWorld;
beforeAll(async () => {
  t = await createTestDb();
  state.db = t.db;
  world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), phases: { 'seed-grupy': 'finished' }, facts: ['prizes'] });
  await insertWorld(t.db, world);
}, 60_000);
afterAll(() => t.close());
/** Every cached read forgotten, as after a change to each tournament. */
const forget = () => (state.cache as FakeDataCache).invalidate(world.tournaments.map(({ id }) => tags.tournament(id)));
beforeEach(forget);

const keep = async (n: number) => {
  const rows = await t.db.select({ id: prizes.id }).from(prizes).where(eq(prizes.tournamentId, 'seed-grupy')).orderBy(prizes.position);
  await t.db.update(prizes).set({ visible: false }).where(eq(prizes.tournamentId, 'seed-grupy'));
  if (n) await t.db.update(prizes).set({ visible: true }).where(and(eq(prizes.tournamentId, 'seed-grupy'), inArray(prizes.id, rows.slice(0, n).map((r) => r.id))));
};

describe('what Start reads', () => {
  it('runs a bounded number of statements, whatever the size', async () => {
    const run = vi.spyOn(t.client, 'query');
    const counts: number[] = [];
    for (const slug of ['seed-liga', 'seed-grupy', 'seed-swiss']) {
      forget();
      run.mockClear();
      expect(await loadStart(slug), slug).not.toBeNull();
      counts.push(run.mock.calls.length);
    }
    expect(Math.max(...counts), counts.join(', ')).toBeLessThanOrEqual(MOST_STATEMENTS);
  });

  it('is the same at any hour, so the stored page stays right', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime('2026-11-20T12:00:00Z');
      const now = await loadStart('seed-liga');
      vi.setSystemTime('2027-02-01T03:00:00Z');
      expect(await loadStart('seed-liga')).toEqual(now);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not find a draft or an unknown tournament', async () => {
    expect(await loadStart('no-such')).toBeNull();
    await t.db.update(tournaments).set({ status: 'draft' }).where(eq(tournaments.slug, 'seed-lan'));
    expect(await loadStart('seed-lan')).toBeNull();
    expect(await loadMember('seed-lan', world.teams.find((x) => x.tournamentId === 'seed-lan')!.id)).toBeNull();
  });
});

describe('one or two prizes', () => {
  it('stand on Start, which then offers no page for them; from three on, or with none, the page stays', async () => {
    const at = async (n: number) => {
      forget();
      await keep(n);
      const { page } = (await loadStart('seed-grupy'))!;
      return { lines: page.prizes.length, page: page.prizesPage, map: (await listPrizesOnStart(t.db)).has('seed-grupy') };
    };
    expect(await at(3)).toEqual({ lines: 0, page: true, map: false });
    expect(await at(0)).toEqual({ lines: 0, page: true, map: false });
    // The first two prizes of the pool are both for the first place: one line.
    expect(await at(2)).toEqual({ lines: 1, page: false, map: true });
    expect(await at(1)).toEqual({ lines: 1, page: false, map: true });
  });

  it('say the money, and who won it', async () => {
    await keep(1);
    const { page } = (await loadStart('seed-grupy'))!;
    expect(page.prizes[0]).toMatchObject({ title: '1', cash: true });
    expect(page.prizes[0].items[0].name).toMatch(/zł/);
    expect(page.teams.some((team) => team.id === page.prizes[0].team)).toBe(true);
  });
});

it("counts the winners people picked, and names nobody", async () => {
  await t.db.delete(pickemPicks).where(eq(pickemPicks.tournamentId, 'seed-liga'));
  const [a, b] = world.teams.filter((x) => x.tournamentId === 'seed-liga').map((x) => x.id);
  await t.db.insert(users).values(['p1', 'p2', 'p3', 'p4'].map((id) => ({ id }))).onConflictDoNothing();
  await t.db.insert(pickemPicks).values([
    { tournamentId: 'seed-liga', userId: 'p1', predictions: { kind: 'placement-baskets', baskets: { place_1: [a] } } },
    { tournamentId: 'seed-liga', userId: 'p2', predictions: { kind: 'team-scores', scores: { [a]: 3, [b]: 1 } } },
    { tournamentId: 'seed-liga', userId: 'p3', predictions: { kind: 'placement-baskets', baskets: { place_1: [b] } } },
    { tournamentId: 'seed-liga', userId: 'p4', predictions: { kind: 'older', teams: [] } as never },
  ]);
  const run = vi.spyOn(t.client, 'query');
  run.mockClear();
  expect(await readWinnerPicks(t.db, 'seed-liga')).toEqual({ total: 3, byTeam: { [a]: 2, [b]: 1 } });
  expect(run).toHaveBeenCalledTimes(1);
});

describe("a member's part", () => {
  it('has the five of their own team, and nothing for a team of another tournament', async () => {
    const team = world.teams.find((x) => x.tournamentId === 'seed-liga')!;
    const found = await loadMember('seed-liga', team.id);
    const [some] = await t.db.select().from(teamMembers).where(and(eq(teamMembers.tournamentId, 'seed-liga'), eq(teamMembers.teamId, team.id)));
    expect(found).toMatchObject({ id: team.id });
    expect(found!.five).toHaveLength(5);
    expect(found!.five.map((p) => p.name)).toContain(some.nickname);
    expect(await loadMember('seed-swiss', team.id)).toBeNull();
  });
});
