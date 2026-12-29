// @vitest-environment node
// Tabela and Nagrody say the same about who stands where: every table's places, the bracket's
// champion, its final, and who can no longer come to the LAN. They read the database apart and share
// the rules (computeStandings, readBracket, the qualifier's engine), so this holds their readings
// together, on the imported tournaments, on the seed's and round by round through the LAN qualifier.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { finalMatch, finalPlaces, stillIn, type Contest } from '@/features/content';
import { loadContest } from '@/features/content/queries';
import { sectionOf } from '@/features/formats';
import { buildView, type ScheduleRows } from '@/features/schedule';
import { listSchedule } from '@/features/schedule/queries';
import { buildTablesView, tablesData, type TablesRows, type TablesView } from '@/features/tables';
import { listTables } from '@/features/tables/queries';
import { stages, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { runImport } from '../../../../scripts/import/run';
import { buildSeed, FACTS, insertWorld, SEED_TOURNAMENTS } from '../../../../scripts/seed';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));
const NOW = new Date('2026-11-20T12:00:00.000Z');

interface Read { contest: Contest; schedule: ScheduleRows; tables: TablesRows; view: (schedule: ScheduleRows, tables: TablesRows) => TablesView }

async function readBoth(t: TestDb, slug: string): Promise<Read> {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
  const stageRows = await t.db.select({ kind: stages.kind, settings: stages.settings }).from(stages).where(eq(stages.tournamentId, row.id));
  const { formatPreset: format, locale, timeZone, name, theme } = row;
  return {
    contest: (await loadContest(t.db, row.id)).contest, schedule: await listSchedule(t.db, row.id), tables: await listTables(t.db, row.id),
    view: (schedule, tables) => buildTablesView(
      buildView(schedule, { format, locale, timeZone, name, theme, captainsSchedule: false, base: `/${slug}`, streamUrl: null }), tablesData(tables, schedule), stageRows,
    ),
  };
}

/** The teams Tabela shows as out of the race for the LAN: those it draws, certain, in the matches for the places below it, and those whose place below it is certain. */
function belowLan(view: TablesView): string[] {
  const q = view.qualifier?.view;
  if (!q) return [];
  const playing = q.matches.filter((m) => m.stage === 'P').flatMap((m) => [m.a, m.b].filter((id, i) => id && (m.state !== 'future' || m.known?.[i])));
  const placed = q.placements.filter((p) => !p.lan && p.round <= q.after).map((p) => p.teamId);
  return [...new Set([...playing, ...placed])].filter((id) => id !== null).sort();
}

/** The same tournament when `round` of its qualifier was over and nothing after it was paired. */
function upTo(round: number, { contest, schedule, tables }: Read): { contest: Contest; schedule: ScheduleRows; tables: TablesRows } {
  const qualifier = new Set(tables.stages.filter((s) => s.qualifier).map((s) => s.id));
  const kept = (m: { stageId: string; round: number }) => qualifier.has(m.stageId) && m.round <= round;
  return { contest: { ...contest, finished: false, matches: contest.matches.filter(kept) }, schedule: { ...schedule, matches: schedule.matches.filter(kept) }, tables };
}

/**
 * The same tournament with its qualifier played to the end: no imported season and no seed is past
 * its Swiss rounds, so the rest is the result the format itself projects, written as real rows.
 */
function playedOut({ contest, schedule, tables, ...read }: Read): Read {
  const stage = tables.stages.find((s) => s.qualifier)!;
  const { matches: all, tiebreak } = tablesData(tables, schedule).qualifier!.view!;
  const advanced = tiebreak?.advanced ?? null;
  const stageMatches = all.map((m) => {
    const known = schedule.matches.find((x) => x.id === m.id);
    const like = known ?? { ...schedule.matches.find((x) => x.stageId === stage.id)!, id: m.id, slug: m.id, replacesMatchId: null, code: m.slot ?? null };
    return { ...like, round: m.round, teamAId: m.a, teamBId: m.b, scoreA: m.sa, scoreB: m.sb, status: m.b ? 'completed' as const : 'bye' as const, winnerTeamId: !m.b || m.sa > m.sb ? m.a : m.b };
  });
  const others = schedule.matches.filter((m) => m.stageId !== stage.id);
  return {
    ...read,
    schedule: { ...schedule, matches: [...others, ...stageMatches] },
    contest: { ...contest, matches: [...others, ...stageMatches], stages: contest.stages.map((s) => (s.lan ? { ...s, lan: { ...s.lan, advanced } } : s)) },
    tables: { ...tables, stages: tables.stages.map((s) => (s === stage ? { ...s, qualifier: { ...s.qualifier!, advanced } } : s)) },
  };
}

const outside = (contest: Contest): string[] => {
  const inside = new Set(stillIn(contest, new Set())?.teamIds);
  return [...new Set(contest.groups.flatMap((g) => g.teamIds))].filter((id) => !inside.has(id)).sort();
};

const contestField = ({ contest }: Read) => new Set(contest.groups.flatMap((g) => g.teamIds)).size;

function agree(of: () => Read) {
  it('give every team the same place in its table', () => {
    const { contest, schedule, tables, view } = of();
    const places = (rows: readonly { teamId: string; place: number }[]) => rows.map((r) => [r.place, r.teamId]);
    const theirs = new Map(contest.tables.map((t) => [t.groupId, places(t.standings.rows)]));
    const groups = view(schedule, tables).groups;
    expect(new Set(groups.map((g) => g.id))).toEqual(new Set(theirs.keys()));
    for (const g of groups) expect(places(g.rows), g.name).toEqual(theirs.get(g.id));
  });

  it('name the same champion, and draw the same match as the final', () => {
    const { contest, schedule, tables, view } = of();
    const page = view(schedule, tables);
    const drawn = page.bracket.filter((m) => m.slug && sectionOf(m) === 'final');
    const final = contest.stages.some((s) => s.kind === 'bracket') ? finalMatch(contest) : null;
    expect(drawn.map((m) => m.id)).toEqual(final ? [final.id] : []);
    expect(page.champion).toBe(final ? finalPlaces(contest)[0]?.teamIds[0] ?? null : null);
    if (final?.status === 'completed') expect(drawn[0].winnerId).toBe(page.champion);
  });

  it('put the same teams out of the way to the LAN, after every round of a qualifier', () => {
    const now = of();
    if (!tablesData(now.tables, now.schedule).qualifier?.view) return;
    const read = playedOut(now);
    const last = Math.max(...read.schedule.matches.map((m) => m.round));
    const out = Array.from({ length: last }, (_, i) => {
      const at = upTo(i + 1, read);
      const theirs = outside(at.contest);
      expect(belowLan(read.view(at.schedule, at.tables)), `after round ${i + 1}`).toEqual(theirs);
      return theirs.length;
    });
    // In the end all but the four who go to the LAN, and nobody before the Swiss is over.
    expect([out[1], out[last - 1]]).toEqual([0, contestField(read) - 4]);
  });
}

function together(slugs: readonly string[], fill: (t: TestDb) => Promise<unknown>) {
  let t: TestDb;
  const reads = new Map<string, Read>();
  beforeAll(async () => {
    t = await createTestDb();
    await fill(t);
    for (const slug of slugs) reads.set(slug, await readBoth(t, slug));
  }, 300_000);
  afterAll(() => t.close());
  describe.each(slugs)('%s', (slug) => agree(() => reads.get(slug)!));
}

describe('the published fixtures', () => {
  const slugs = ['pdl-s2', 'wiosenna'];
  together(slugs, (t) => runImport(t.db, slugs.map((s) => join(FIXTURES, s)), { anonymize: false, prune: false, publishedDirs: [FIXTURES] }));
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  together(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], (t) => runImport(t.db, [CAPTURES!], { anonymize: false, prune: false, publishedDirs: [join(CAPTURES!, 'published'), FIXTURES] }));
});

describe.each(['draw', 'mid-season', 'matchday', 'playoffs', 'finished'])("the seed's tournaments, %s", (phase) => {
  const having = SEED_TOURNAMENTS.filter((x) => (x.phases as readonly string[]).includes(phase)).map((x) => x.id);
  together(having, (t) => insertWorld(t.db, buildSeed({ now: NOW, only: having, phases: Object.fromEntries(having.map((id) => [id, phase])), facts: FACTS })));
});
