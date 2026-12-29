// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { prizes, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { getDataset } from '@/features/stats/queries';
import { deriveModel } from '@/features/stats';
import { buildSeed, insertWorld, type SeedWorld } from '../../../scripts/seed';
import { importedDb, TOURNAMENT_ID } from '@/features/stats/testing/imported';
import { writeLocalPrizes } from '../../../scripts/import/local-prizes';
import { buildRace } from './domain/race';
import { CONTEST_READS, listPrizes, listRules, loadContest, PRIZE_READS, RULEBOOK_READS } from './queries';

async function race(t: TestDb, id: string) {
  const [rows, view, dataset] = [await listPrizes(t.db, id), await loadContest(t.db, id), await getDataset(id, t.db)];
  return buildRace(rows, { contest: view.contest, teams: new Map(view.teams.map((x) => [x.id, x])), outOfPlay: new Set(view.outOfPlay), model: dataset?.perfs.length ? deriveModel(dataset) : null });
}
const now = (lines: Awaited<ReturnType<typeof race>>) => lines.map((l) => (l.now.kind === 'won' ? l.now.teams.map((x) => x.name) : l.now.kind));

describe('a full pool in the seed', () => {
  let t: TestDb;
  let world: SeedWorld;
  beforeAll(async () => {
    t = await createTestDb();
    world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), phases: { 'seed-grupy': 'finished' }, facts: ['prizes'] });
    await insertWorld(t.db, world);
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

  it('counts its statements, whatever the size', async () => {
    const run = vi.spyOn(t.client, 'query');
    await listPrizes(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(PRIZE_READS);
    run.mockClear();
    await loadContest(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(CONTEST_READS);
    run.mockClear();
    await listRules(t.db, 'seed-grupy');
    expect(run).toHaveBeenCalledTimes(RULEBOOK_READS);
  });

  it('reads nothing of another tournament', async () => {
    expect(await listPrizes(t.db, 'seed-liga')).toEqual([]);
    const { teams, contest } = await loadContest(t.db, 'seed-liga');
    expect(teams.some((x) => world.teams.find((w) => w.id === x.id)?.tournamentId !== 'seed-liga')).toBe(false);
    expect(contest.finished).toBe(false);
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

  it('number the rules of a rulebook, each with its text', async () => {
    const book = await listRules(t.db, TOURNAMENT_ID['pdl-s2']);
    expect(book).toHaveLength(15);
    expect(book.map((s) => s.number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(book.flatMap((s) => s.rules).every((r) => r.body.trim().length > 0)).toBe(true);
  });

  it('take the prizes into a database imported before them, twice with the same result', async () => {
    await t.db.delete(prizes).where(eq(prizes.tournamentId, wiosenna));
    await t.db.insert(prizes).values({ tournamentId: wiosenna, id: 'mMksabfdNkRLeT94lqaa', category: '1. Miejsce', description: '', details: 'Customowe puzle', position: 0 });
    expect((await race(t, wiosenna)).map((l) => [l.rule, l.items[0].name])).toEqual([[{ kind: 'place', from: 1, to: 1 }, 'Customowe puzle']]);
    const [before] = await t.db.select().from(tournaments).where(eq(tournaments.id, wiosenna));
    await t.db.update(tournaments).set({ features: { ...before.features, prizes: { enabled: false } } }).where(eq(tournaments.id, wiosenna));
    for (let i = 0; i < 2; i++) expect(await writeLocalPrizes(t.db)).toEqual(['/wiosenna: 7 prizes']);
    expect(await t.db.select().from(prizes).where(eq(prizes.tournamentId, wiosenna))).toHaveLength(7);
    expect(await t.db.select().from(prizes).where(and(eq(prizes.tournamentId, wiosenna), eq(prizes.details, 'Customowe puzle')))).toHaveLength(0);
    const [after] = await t.db.select().from(tournaments).where(eq(tournaments.id, wiosenna));
    expect(after.features.prizes.enabled).toBe(true);
  });
});
