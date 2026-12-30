// @vitest-environment node
// Every division, group, Swiss round and bracket of the imported tournaments is what the old site
// published: the two fixtures in CI, the four full captures where they are on disk. The only allowed
// differences are the owner's corrected scores and no points for a 0:0, and what they change is listed row by row; every kind
// of mistake the pages could make is made on purpose once, and the comparison has to see it.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildQualifier } from '@/features/formats';
import { buildView, type ScheduleRows } from '@/features/schedule';
import { listSchedule } from '@/features/schedule/queries';
import { buildTablesView, tablesData, type TablesRows, type TablesView } from '@/features/tables';
import { listTables } from '@/features/tables/queries';
import { stages, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { runImport } from '../../../../scripts/import/run';
import { compareTables } from './compare-tables';
import { readOldCapture } from './old-capture';
import oldChart from './old-lan-qualifier.json';
import { withCorrections } from './old-tables';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

interface Read { schedule: ScheduleRows; tables: TablesRows }
interface Page { read: Read; view: (change?: (read: Read) => void) => TablesView }

/** What Tabela's pages are drawn from; `change` spoils the rows first. */
async function pageOf(t: TestDb, slug: string): Promise<Page> {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
  const stageRows = await t.db.select({ kind: stages.kind, settings: stages.settings }).from(stages).where(eq(stages.tournamentId, row.id));
  const read: Read = { schedule: await listSchedule(t.db, row.id), tables: await listTables(t.db, row.id) };
  const { formatPreset: format, locale, timeZone, name, theme } = row;
  return {
    read,
    view: (change) => {
      const mine = structuredClone(read);
      change?.(mine);
      const schedule = buildView(mine.schedule, { format, locale, timeZone, name, theme, captainsSchedule: false, base: `/${slug}`, streamUrl: null });
      return buildTablesView(schedule, tablesData(mine.tables, mine.schedule), stageRows);
    },
  };
}

/** What the owner's corrected scores (owner-corrections.json) change, and what a 0:0 without points does (Challenger, Grupa A), all of it: no team changes its place through the second. */
const CORRECTED: Record<string, string[]> = {
  letnia: [],
  pdl: [
    ...['C0LeY1k40GZ9ICruOeQa', 'S2mhvWQqAP69DXVd74HV', 'SzXRBRA870NoIOPU1FyZ', 'YgBE0C7RHWlqAE1fQQWE', 'f3CRJP9gu4iDJgPP2jtf', 'pbxZdhd4Rh3YnrvWyMax', 'rsWbPIl6RIkmstpPMToS', 'sL4C6mkCMKxfLK1fz6Mr'].map((id) => `row: Challenger, ${id}`),
    'row: Elite, 3dkzIWuFD6ZYTFtlVALw', 'row: Elite, ghoBqZiO3hup5H5z6llI', 'meeting: Elite, z8jaivAAINvlU1Wqk78x',
  ],
  'pdl-s2': [],
  // Adaś, ile za tę Robotę? falls from second to fourth; the schedule strength of those who played the two teams moves.
  wiosenna: [
    ...['0OKTuz7PNdsMzKgvRrOh', '2zOyLiVvkJdIHzYb8klX', 'Ii52VFXiWLS9NcKCAi58', 'JPlDAQPMryxuV5zieUNY', 'Qd2pcCSNMtf8k2LOvkSI', 'RXEbqcFKE0XaWIcufsnj', 'ascZbE2c3v568Yb2bsFN', 'bvpFdNauTeF17fx69L2c', 'c6KuothJZCHyA09sPTJF', 'omyDOuB6gb9syLuqDORc', 'zdMgjFO2iTIcCQXwXEn2'].map((id) => `row: Grupa A, ${id}`),
    'order: Grupa B', ...['VLI67jzh3hYFx9Eysnbn', 'u6kMrDWsUi2WF6GKhWH5', 'nVzav95nziXL8mddtpix', 'H3HMslxOZ1zcTd7oX2Ro', 'zO8OY2bf8lYsydnqKTrQ', 'vuFoaCjeDtrCrawOqWRw', 'x2vbMbrLklQ5Fogl1poE'].map((id) => `row: Grupa B, ${id}`),
    'meeting: Grupa B, HVwwRd87bSFsCzkph25p', 'meeting: Grupa B, cxozIoYGO0ViB55POI36', 'bracket score: ub-r1-p3',
  ],
};

/** The teams that were thrown out or left while the tournament ran: the published tables keep them with all their results. */
const GONE: Record<string, Record<string, number>> = { letnia: { eliminated: 23 }, pdl: { eliminated: 1 }, 'pdl-s2': {}, wiosenna: { banned: 3 } };

/** The mistakes the pages could make, each made once on purpose, and what the comparison then says. */
type Mistake = [name: string, slugs: string[], kinds: string[], view: (page: Page) => TablesView];
const edit = (page: Page, change: (view: TablesView) => void) => { const view = page.view(); change(view); return view; };
const lastOf = <T,>(list: readonly T[], ok: (x: T) => boolean): T => [...list].reverse().find(ok)!;
const MISTAKES: Mistake[] = [
  ['two teams level on points in the wrong order', ['wiosenna', 'letnia'], ['order'], (p) => edit(p, ({ groups }) => {
    const { rows } = groups.find((g) => g.rows.some((r, i) => r.record.points === g.rows[i + 1]?.record.points))!;
    const at = rows.findIndex((r, i) => r.record.points === rows[i + 1]?.record.points);
    [rows[at], rows[at + 1]] = [rows[at + 1], rows[at]];
  })],
  ['one result turned round', ['wiosenna', 'pdl', 'letnia', 'pdl-s2'], ['row', 'meeting'], (p) => p.view(({ schedule }) => {
    const m = schedule.matches.find((x) => x.groupId && x.status === 'completed' && x.scoreA !== x.scoreB)!;
    Object.assign(m, { scoreA: m.scoreB, scoreB: m.scoreA, winnerTeamId: m.winnerTeamId === m.teamAId ? m.teamBId : m.teamAId });
  })],
  ['a finished match left out', ['wiosenna', 'pdl', 'letnia', 'pdl-s2'], ['row', 'meeting'], (p) => p.view(({ schedule }) => {
    const gone = schedule.matches.find((x) => x.groupId && x.status === 'completed')!;
    schedule.matches = schedule.matches.filter((x) => x !== gone);
  })],
  ['a team in the wrong group', ['wiosenna', 'pdl', 'letnia'], ['order', 'row'], (p) => p.view(({ tables }) => {
    const other = tables.groups.find((g) => g.id !== tables.groupTeams[0].groupId)!.id;
    tables.groupTeams = tables.groupTeams.map((x, i) => (i ? x : { ...x, groupId: other }));
  })],
  ...(['banned', 'eliminated'] as const).map((status): Mistake => [`the ${status} teams left out`, status === 'banned' ? ['wiosenna'] : ['pdl', 'letnia'], ['order'], (p) => p.view(({ schedule, tables }) => {
    const out = new Set(schedule.teams.filter((x) => x.status === status).map((x) => x.id));
    tables.groupTeams = tables.groupTeams.filter((x) => !out.has(x.teamId));
  })]),
  ['a mark one place too long', ['wiosenna'], ['row'], (p) => p.view(({ tables }) => { tables.groups[0].highlights[0].count += 1; })],
  ['a mark of another colour', ['wiosenna'], ['row'], (p) => p.view(({ tables }) => { tables.groups[1].highlights[1].color = '#fffffe'; })],
  ['a missing division', ['pdl', 'letnia'], ['tables', 'order', 'row'], (p) => edit(p, ({ groups }) => { groups.pop(); })],
  ['a bracket match in another round', ['wiosenna', 'letnia'], ['bracket place'], (p) => edit(p, ({ bracket }) => { bracket[0].round += 1; })],
  ['a bracket match lost', ['wiosenna', 'letnia'], ['bracket matches'], (p) => edit(p, ({ bracket }) => { bracket.splice(1, 1); })],
  ['a winner sent to the other side of the next match', ['wiosenna', 'letnia'], ['bracket winner goes to'], (p) => edit(p, ({ bracket }) => {
    const { feeders } = lastOf(bracket, (m) => !!m.feeders.a);
    [feeders.a, feeders.b] = [feeders.b, feeders.a];
  })],
  ['a loser who comes down into the wrong match', ['letnia'], ['bracket loser goes to'], (p) => edit(p, ({ bracket }) => {
    const [x, y] = bracket.filter((m) => m.feeders.a?.result === 'loser' || m.feeders.b?.result === 'loser');
    [x.feeders, y.feeders] = [y.feeders, x.feeders];
  })],
  ['the wrong winner of a bracket match', ['wiosenna', 'letnia'], ['bracket score'], (p) => edit(p, ({ bracket }) => { bracket[0].winnerId = 'someone'; })],
  ['the two teams of a bracket match changed over', ['wiosenna', 'letnia'], ['bracket teams'], (p) => edit(p, ({ bracket }) => { const m = lastOf(bracket, (x) => !!x.a && !!x.b); [m.a, m.b] = [m.b, m.a]; })],
  ['a Swiss match drawn in another round', ['pdl-s2'], ['chart match'], (p) => edit(p, ({ qualifier }) => { qualifier!.view!.matches.find((m) => m.stage === 'B' && m.round === 2)!.round = 3; })],
  ['a Swiss match under another record', ['pdl-s2'], ['chart match'], (p) => edit(p, ({ qualifier }) => { qualifier!.view!.matches.find((m) => m.stage === 'B' && m.round === 2)!.recA = [0, 1]; })],
  ['a paired Swiss match not drawn', ['pdl-s2'], ['chart matches', 'chart match'], (p) => edit(p, ({ qualifier }) => { qualifier!.view!.matches.shift(); })],
  ['the qualifier not drawn', ['pdl-s2'], ['qualifier'], (p) => edit(p, ({ qualifier }) => { qualifier!.view = null; })],
  ['a match of the seeded four without its slot', ['pdl-s2'], ['qualifier row', 'chart match'], (p) => p.view(({ schedule }) => { schedule.matches.find((m) => m.code === 'o1')!.code = null; })],
  ['the seeds upside down', ['pdl-s2'], ['qualifier order'], (p) => p.view(({ tables }) => { tables.seeds = tables.seeds.map((s) => ({ ...s, mmr: s.mmr && 10_000 - s.mmr })); })],
  ['the line of the qualifier after another team', ['pdl-s2'], ['qualifier line'], (p) => edit(p, ({ qualifier }) => {
    // The Swiss part taken for over, with three teams level at its cut.
    const q = qualifier!.view!;
    q.matches = q.matches.map((m) => (m.stage === 'B' ? { ...m, state: 'played' } : m));
    q.tiebreak = { teams: qualifier!.field.filter((id) => !q.groupA.includes(id)).slice(0, 3), advanced: [], record: [2, 1], round: 3, decided: false };
  })],
  ['other seeded teams', ['pdl-s2'], ['qualifier row'], (p) => p.view(({ tables }) => { tables.stages = tables.stages.map((s) => ({ ...s, qualifier: s.qualifier && { ...s.qualifier, groupA: tables.groupTeams.map((x) => x.teamId).filter((id) => !s.qualifier!.groupA.includes(id)).slice(0, 4) } })); })],
];

function parity(slugs: string[], root: string, source: () => string[], published: string[]) {
  let t: TestDb;
  const pages = new Map<string, Page>();
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, source(), { anonymize: false, prune: false, publishedDirs: published });
    for (const slug of slugs) pages.set(slug, await pageOf(t, slug));
  }, 300_000);
  afterAll(() => t.close());

  it.each(slugs)('%s: every table, meeting, round and bracket is the published one', (slug) => {
    expect(compareTables(withCorrections(readOldCapture(root, slug)), pages.get(slug)!.view())).toEqual([]);
  });

  it.each(slugs)("%s: the owner's corrected scores and rule for 0:0 are all that the published tables lacked", (slug) => {
    const found = compareTables(readOldCapture(root, slug), pages.get(slug)!.view());
    expect(found.map((d) => `${d.kind}: ${d.what}`).sort()).toEqual([...CORRECTED[slug]].sort());
  });

  it.each(slugs)('%s: a banned or eliminated team stands in its table as published', (slug) => {
    const { read, view } = pages.get(slug)!;
    const status = new Map(read.schedule.teams.map((x) => [x.id, x.status]));
    const shown = view().groups.flatMap((g) => g.rows).filter((r) => status.get(r.teamId) !== 'verified');
    const count: Record<string, number> = {};
    for (const r of shown) count[status.get(r.teamId)!] = (count[status.get(r.teamId)!] ?? 0) + 1;
    expect(count).toEqual(GONE[slug]);
  });

  it.each(MISTAKES.flatMap(([name, on, kinds, view]) => on.filter((s) => slugs.includes(s)).map((slug) => [slug, name, kinds, view] as const)))('%s: sees %s', (slug, _name, kinds, view) => {
    const found = compareTables(withCorrections(readOldCapture(root, slug)), view(pages.get(slug)!));
    expect([...new Set(found.map((d) => d.kind))]).toEqual(expect.arrayContaining(kinds));
  });
}

type OldChart = { after: number; totalRounds: number; groupA: string[]; tiebreak: unknown; matches: unknown[][]; placements: unknown[][] };

describe("PDL S2's chart, round by round", () => {
  // Written once by the old site's own view model (src/components/format-preview/model.ts at b6d94e9a)
  // from this fixture: each round as it stood when it was paired and when it was played.
  const { field, states } = oldChart as unknown as { field: string[]; states: Record<string, OldChart> };
  const capture = readOldCapture(FIXTURES, 'pdl-s2');
  const groupA = capture.docs('tournaments')[0].data.swiss.lanQualifier.groupA as string[];

  it.each(Object.entries(states))('round %s: the same matches, records, places and teams already certain', (state, old) => {
    const [round, how] = [Number(state.split(' ')[0]), state.split(' ')[1]];
    const real = capture.docs('matches').filter((m) => m.data.lanStage && m.data.round <= round).map(({ id, data: d }) => {
      const done = d.status === 'completed' && !(how === 'paired' && d.round === round);
      return { id, stage: d.lanStage, slot: d.lanSlot ?? undefined, round: d.round, a: d.teamA.id, b: d.teamB.id, sa: done ? d.teamA.score : 0, sb: done ? d.teamB.score : 0, done, winner: done ? d.winnerId : null };
    });
    const now = buildQualifier(field, groupA, real, { advanced: null });
    expect({
      after: now.after, totalRounds: now.totalRounds, groupA: now.groupA, tiebreak: now.tiebreak,
      matches: now.matches.map((m) => [m.id, m.stage, m.round, m.a, m.b, `${m.sa}:${m.sb}`, m.recA.join('-'), m.recB.join('-'), m.state, m.known ?? null]),
      placements: now.placements.map((x) => [x.place, x.teamId, x.round, x.lan]),
    }).toEqual(old);
  });
});

describe('the published fixtures', () => {
  parity(['pdl-s2', 'wiosenna'], FIXTURES, () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)), [FIXTURES]);
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  parity(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], CAPTURES ?? '', () => [CAPTURES!], CAPTURES ? [join(CAPTURES, 'published'), FIXTURES] : []);
});
