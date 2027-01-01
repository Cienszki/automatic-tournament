// @vitest-environment node
// What Start says of the four tournaments is what the old site published: the results, the champion and the
// placings, the short table, the teams with their five and their record, and the newest record. The page
// is built by its own reads; the old side is the captured documents and the published dataset, so a fact lost
// or changed on the way shows here. The fixtures run in CI, the full captures where they are on disk.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { StartPage } from '@/features/start';
import { deriveModel, newestRecords, type StatsDataset } from '@/features/stats';
import { tags } from '@/platform/cache';
import type { FakeDataCache } from '@/platform/cache/testing';
import { matches, stages, teams, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { runImport } from '../../../../scripts/import/run';
import { shownTime } from './expected-dates';
import { oldTime, readOldCapture, type Data, type OldCapture } from './old-capture';
import { oldBracket, oldRounds, oldTables, withCorrections } from './old-tables';
import { oldTeamsPage } from './old-teams';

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

const { loadStart } = await import('../(site)/load');

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

const record = (w: number, d: number, l: number) => (d ? `${w}–${d}–${l}` : `${w}–${l}`);

/** The series the old site counted for a team, from the documents; the byes of a bracket are no documents. */
function oldRecord(capture: OldCapture, id: string): string | null {
  const mine = capture.docs('matches').filter((m) => m.data.status === 'completed' && [m.data.teamA?.id, m.data.teamB?.id].includes(id))
    .map(({ data: { teamA, teamB } }) => (teamA.id === id ? [teamA.score, teamB.score] : [teamB.score, teamA.score]) as [number, number]);
  const n = (ok: (own: number, other: number) => boolean) => mine.filter(([own, other]) => ok(own, other)).length;
  // Nobody came: both lost (the owner's rule of 2026-12-30).
  return mine.length ? record(n((a, b) => a > b), n((a, b) => a === b && a > 0), n((a, b) => a < b || (a === 0 && b === 0))) : null;
}

/** When a match was played: Letnia's documents keep it beside the week it was set for. */
const oldAt = (m: Data) => oldTime(m.dateTime) ?? oldTime(m.scheduledFor || m.scheduled_for);

/** The one player the owner took off a team (owner-corrections.json, pdl-bociarnia-junior-kildren-left). */
const LEFT: Record<string, string> = { pdl: 'Przepraszam' };

const DATASET: Record<string, string> = {
  'pdl-s2': join(FIXTURES, 'pdl-s2', 'published', 'stats-dataset.json'), wiosenna: join(FIXTURES, 'wiosenna', 'published', 'stats-dataset.json'),
  pdl: join(CAPTURES ?? '', 'published', 'pdl', 'stats-dataset.json'),
};

interface Seen { page: StartPage; capture: OldCapture; idOf: Map<string, string> }

function parity(slugs: string[], root: string, source: () => string[]) {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    state.db = t.db;
    await runImport(t.db, source(), { anonymize: false, prune: false, publishedDirs: [] });
    ids = (await t.db.select({ id: tournaments.id }).from(tournaments)).map((x) => x.id);
  }, 300_000);
  afterAll(() => t.close());

  /** Every cached read forgotten, as after a change. */
  const forget = () => (state.cache as FakeDataCache).invalidate(ids.map((id) => tags.tournament(id)));
  let ids: string[];

  const see = async (slug: string): Promise<Seen> => {
    forget();
    const { page, shell } = (await loadStart(slug))!;
    const rows = await t.db.select({ id: matches.id, slug: matches.slug }).from(matches).where(eq(matches.tournamentId, shell.id));
    return { page, capture: withCorrections(readOldCapture(root, slug)), idOf: new Map(rows.map((m) => [m.slug!, m.id])) };
  };

  it.each(slugs)('%s: the latest results, with their teams, scores and hours', async (slug) => {
    const { page, capture, idOf } = await see(slug);
    const docs = new Map(capture.docs('matches').map((m) => [m.id, m.data]));
    const lines = page.results.latest;
    expect(lines).toHaveLength(6);
    expect(lines.map((l) => [l.teams, l.names, l.score, l.time])).toEqual(lines.map((l) => {
      const m = docs.get(idOf.get(l.id)!)!;
      const name = (side: Data) => capture.docs('teams').find((x) => x.id === side.id)!.data.name.trim();
      return [[m.teamA.id, m.teamB.id], [name(m.teamA), name(m.teamB)], [m.teamA.score, m.teamB.score], shownTime(oldAt(m)!)];
    }));
    // None of the others was played later.
    const shown = new Set(lines.map((l) => idOf.get(l.id)!));
    const last = Math.min(...lines.map((l) => l.at!));
    expect([...docs].filter(([id, m]) => !shown.has(id) && m.status === 'completed' && oldAt(m)! > last).map(([id]) => id)).toEqual([]);
  });

  it.each(slugs)('%s: every team with its five and its record', async (slug) => {
    const { page, capture } = await see(slug);
    const old = oldTeamsPage(capture).filter((x) => !['pending', 'rejected'].includes(x.data.status));
    const of = new Map(old.map((x) => [x.id, x]));
    expect(page.cards.map((c) => c.team).sort()).toEqual([...of.keys()].sort());
    const facts = (id: string) => [of.get(id)!.name.trim(), of.get(id)!.players.map(([name]) => name.trim()).filter((name) => name !== LEFT[capture.slug]).sort(), oldRecord(capture, id)];
    expect(page.cards.map((c) => [page.teams.find((x) => x.id === c.team)!.name, c.five.map((p) => p.name.trim()).sort(), c.record])).toEqual(page.cards.map((c) => facts(c.team)));
  });

  it.each(slugs.filter((s) => s !== 'pdl-s2'))('%s: the champion, the final and the placings', async (slug) => {
    const { page, capture, idOf } = await see(slug);
    const final = oldBracket(capture).find((m) => m.winner && !m.winnerTo && m.side !== 'third_place');
    const champion = final?.winner ?? oldTables(capture).find((x) => x.name === 'Elite')!.rows[0].teamId;
    expect(page.moments.champion?.team).toBe(champion);
    expect(page.now?.kind).toBe('placings');
    const places = page.now?.kind === 'placings' ? page.now.places : [];
    if (!final) return expect(places.map((p) => [p.team, p.place])).toEqual(oldTables(capture).find((x) => x.name === 'Elite')!.rows.slice(1, 4).map((r, i) => [r.teamId, [i + 2, i + 2]]));
    expect(idOf.get(page.moments.champion!.final!.id)).toBe(final.id);
    expect(page.moments.champion!.final).toMatchObject({ loser: final.teams.find((x) => x !== champion), score: [...final.score!].sort((a, b) => b - a).join(':') });
    expect(places[0]).toEqual({ team: final.teams.find((x) => x !== champion), place: [2, 2] });
  });

  it.each(slugs.filter((s) => DATASET[s]))('%s: the newest record', async (slug) => {
    const { page } = await see(slug);
    const [r] = newestRecords(deriveModel(JSON.parse(readFileSync(DATASET[slug], 'utf8')) as StatsDataset), 1);
    expect([page.record!.value, page.record!.heroId, page.record!.holder.kind]).toEqual([r.text, r.heroId, r.holder.kind]);
    expect(page.record!.holder.kind === 'player' ? page.record!.holder.name : page.record!.holder.team).toBe(r.holder.kind === 'player' ? r.holder.name : r.holder.id);
  });

  it.each(slugs)('%s: the short table, as it stands before the playoffs', async (slug) => {
    // The day after the last match of the tables: the bracket is not there yet, one match without a team's result is still to come.
    const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
    const played = await t.db.select().from(stages).where(eq(stages.tournamentId, row.id));
    const [brackets, tables] = [played.filter((x) => x.kind === 'bracket').map((x) => x.id), played.filter((x) => x.kind !== 'bracket').map((x) => x.id)];
    await t.db.update(matches).set({ nextWinnerMatchId: null, nextWinnerSlot: null, nextLoserMatchId: null, nextLoserSlot: null }).where(eq(matches.tournamentId, row.id));
    if (brackets.length) await t.db.delete(matches).where(and(eq(matches.tournamentId, row.id), inArray(matches.stageId, brackets)));
    await t.db.update(tournaments).set({ status: 'active' }).where(eq(tournaments.id, row.id));
    await t.db.update(stages).set({ status: 'active' }).where(eq(stages.tournamentId, row.id));
    const [a, b] = await t.db.select({ id: teams.id }).from(teams).where(eq(teams.tournamentId, row.id)).limit(2);
    await t.db.insert(matches).values({ id: `${slug}-to-come`, slug: 'to-come', tournamentId: row.id, stageId: tables[0], teamAId: a.id, teamBId: b.id, status: 'scheduled', kind: 'showmatch', round: 1, bestOf: 1 } as typeof matches.$inferInsert);
    const { page, capture } = await see(slug);
    expect([page.phase, page.now?.kind]).toEqual(['stage', 'table']);
    const now = page.now?.kind === 'table' ? page.now.tables : [];
    const rounds = oldRounds(capture);
    if (!rounds.length) {
      expect(now.map((x) => [x.name, x.lines.map((l) => [l.team, l.record, l.points])])).toEqual(oldTables(capture).map((x) => [x.name, x.rows.map((r) => [r.teamId, record(r.wins, r.draws, r.losses), r.points])]));
      // Teams nothing separates share a place, as Tabela says it; the old table numbered its rows.
      const places = now.flatMap((x) => x.lines.map((l, i) => l.place === i + 1 || (l.place === x.lines[i - 1]?.place && l.points === x.lines[i - 1].points)));
      return expect(places.every(Boolean)).toBe(true);
    }
    // The old site had no table of the whole Swiss while it was on: every team's series are its rounds'.
    const lines = now[0].lines;
    const won = (id: string) => rounds.filter((m) => m.score && m.teams.includes(id)).map((m) => { const own = m.teams.indexOf(id); return m.score![own] > m.score![1 - own]; });
    expect(lines.map((l) => [l.team, l.record])).toEqual(lines.map((l) => [l.team, record(won(l.team).filter(Boolean).length, 0, won(l.team).filter((x) => !x).length)]));
    expect(lines.map((l) => l.team).sort()).toEqual(capture.docs('teams').map((x) => x.id).sort());
    expect(lines.map((l) => won(l.team).filter(Boolean).length)).toEqual([...lines].map((l) => won(l.team).filter(Boolean).length).sort((x, y) => y - x));
  });
}

describe('the published fixtures', () => {
  parity(['pdl-s2', 'wiosenna'], FIXTURES, () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)));
});

describe.skipIf(!CAPTURES)('the full captures', () => {
  parity(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], CAPTURES ?? '', () => ['letnia', 'pdl', 'pdl-s2', 'wiosenna'].map((s) => join(CAPTURES!, s)));
});
