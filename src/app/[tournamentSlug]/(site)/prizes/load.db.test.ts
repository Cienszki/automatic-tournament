// @vitest-environment node
// The race for the prizes from the database to its lines, with the statistics read as the page reads
// them: the seed's full pool, and the imported tournaments.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { listPrizes, loadContest, raceOf } from '@/features/content/queries';
import { getDataset } from '@/features/stats/queries';
import { importedDb, TOURNAMENT_ID } from '@/features/stats/testing/imported';
import { prizes, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { writeLocalOwnerData } from '../../../../../scripts/import/local-owner-data';
import { buildSeed, insertWorld, type SeedWorld } from '../../../../../scripts/seed';

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
vi.mock('@/platform/cache', async () => {
  const actual = await vi.importActual<typeof import('@/platform/cache')>('@/platform/cache');
  const { fakeDataCache } = await vi.importActual<typeof import('@/platform/cache/testing')>('@/platform/cache/testing');
  return { ...actual, cachedQuery: fakeDataCache().cachedQuery };
});
// React's per-request cache exists only inside Next's server; the loader is the same without it.
vi.mock('../../load-shell', async () => ({ loadShell: (await import('@/features/tournaments/queries')).getPublicTournamentShell }));

const race = async (t: TestDb, id: string) => raceOf(await listPrizes(t.db, id), await loadContest(t.db, id), await getDataset(id, t.db));
const now = (lines: Awaited<ReturnType<typeof race>>) => lines.map((l) => (l.now.kind === 'won' ? l.now.teams.map((x) => x.name) : l.now.kind));

describe('a full pool in the seed', () => {
  let t: TestDb;
  let world: SeedWorld;
  beforeAll(async () => {
    t = await createTestDb();
    world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), phases: { 'seed-grupy': 'finished' }, facts: ['prizes'] });
    await insertWorld(t.db, world);
    state.db = t.db;
  });
  afterAll(() => t.close());

  it('has a line for each rule, every winner found, and no hidden prize', async () => {
    const lines = await race(t, 'seed-grupy');
    expect(lines.map((l) => [l.rule?.kind, l.title, l.items.length])).toEqual([
      ['place', '', 2], ['place', '', 2], ['place', '', 1], ['final-mvp', 'MVP finału', 1], ['statistic', 'Rzeźnik', 1],
      ['statistic', 'Najlepszy support', 1], ['hand', 'Dla widza', 1],
    ]);
    const final = world.matches.find((m) => m.tournamentId === 'seed-grupy' && m.bracketSide === 'final')!;
    const winner = world.teams.find((x) => x.id === final.winnerTeamId)!.name;
    const kinds = now(lines);
    expect(kinds[0]).toEqual([winner]);
    expect(kinds[1]).toHaveLength(1);
    expect(kinds[2]).toHaveLength(2);
    expect(kinds.slice(3)).toEqual(['leaders', 'leaders', 'leaders', 'name']);
  });

  it('is what the page reads, and only where the organizer switched prizes on', async () => {
    const { loadPrizesPage } = await import('./load');
    const page = await loadPrizesPage('seed-grupy');
    expect(page?.lines).toEqual(await race(t, 'seed-grupy'));
    expect(page).toMatchObject({ base: '/seed-grupy', graphic: null, frame: { slug: 'seed-grupy' } });
    const [row] = await t.db.select().from(tournaments).where(eq(tournaments.id, 'seed-liga'));
    expect(row.features.prizes.enabled).toBe(false);
    expect(await loadPrizesPage('seed-liga')).toBeNull();
    expect(await loadPrizesPage('no-such')).toBeNull();
  });
});

describe('the imported tournaments', () => {
  let t: TestDb;
  beforeAll(async () => { t = await importedDb(['wiosenna', 'pdl-s2']); }, 120_000);
  afterAll(() => t.close());
  const wiosenna = TOURNAMENT_ID.wiosenna;

  it('give Wiosenna its two winners, and the seven prizes of the graphic', async () => {
    const lines = await race(t, wiosenna);
    expect(lines.map((l) => l.items.map((i) => `${i.quantity}× ${i.name}`))).toEqual([
      ['5× DM 5 Blink S', '5× Kufel pamiątkowy', '5× Puzzle pamiątkowe', '5× Dyplom'], ['5× Podkładka DM XL', '5× Kufel pamiątkowy', '5× Dyplom'],
    ]);
    expect(now(lines)).toEqual([['Gang sylwka'], ['Adaś, ile za tę Robotę?']]);
  });

  it('keep twelve teams in while the LAN qualifier plays its open group', async () => {
    const id = TOURNAMENT_ID['pdl-s2'];
    await t.db.insert(prizes).values({ tournamentId: id, id: 'p', category: '1. miejsce', description: 'Puchar', position: 1 });
    expect((await race(t, id)).map((l) => l.now)).toMatchObject([{ kind: 'running', of: 12 }]);
    await t.db.delete(prizes).where(eq(prizes.tournamentId, id));
  });

  it('take the prizes into a database imported before them, twice with the same result', async () => {
    await t.db.delete(prizes).where(eq(prizes.tournamentId, wiosenna));
    await t.db.insert(prizes).values({ tournamentId: wiosenna, id: 'mMksabfdNkRLeT94lqaa', category: '1. Miejsce', description: '', details: 'Customowe puzle', position: 0 });
    expect((await race(t, wiosenna)).map((l) => [l.rule, l.items[0].name])).toEqual([[{ kind: 'place', from: 1, to: 1 }, 'Customowe puzle']]);
    const [before] = await t.db.select().from(tournaments).where(eq(tournaments.id, wiosenna));
    await t.db.update(tournaments).set({ features: { ...before.features, prizes: { enabled: false } } }).where(eq(tournaments.id, wiosenna));
    for (let i = 0; i < 2; i++) expect(await writeLocalOwnerData(t.db)).toContain('/wiosenna: 7 prizes');
    expect(await t.db.select().from(prizes).where(eq(prizes.tournamentId, wiosenna))).toHaveLength(7);
    expect(await t.db.select().from(prizes).where(and(eq(prizes.tournamentId, wiosenna), eq(prizes.details, 'Customowe puzle')))).toHaveLength(0);
    const [after] = await t.db.select().from(tournaments).where(eq(tournaments.id, wiosenna));
    expect(after.features.prizes.enabled).toBe(true);
  });
});
