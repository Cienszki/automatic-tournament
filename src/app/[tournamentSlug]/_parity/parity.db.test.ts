// @vitest-environment node
// The teams page, the schedule and the match dialog show what the old pages showed, field by field,
// for the imported tournaments: the two published fixtures in CI, and the four full captures where
// they are on disk (WP-12's data-exports/, git-ignored). The old pages' own mapping code is ported in
// old-*.ts and runs on the captured Firestore documents; causes.ts holds every allowed difference.
//
// PARITY_REPORT=<file> also writes every difference with its cause, as Markdown.

import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTranslator } from 'next-intl';
import { buildView, liveOf, type Words } from '@/features/schedule';
import { listSchedule, readMatchDetail } from '@/features/schedule/queries';
import { buildDataset, deriveModel } from '@/features/stats';
import { loadTournamentInput } from '@/features/stats/queries';
import { teamDirectory, teamPage, teamsSeason } from '@/features/teams';
import { readTeams } from '@/features/teams/queries';
import { tournaments } from '@/platform/db';
import { dayKey, formatDate } from '@/platform/format';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import messages from '../../../../messages/pl.json';
import { runImport } from '../../../../scripts/import/run';
import { causeOf, CAUSES, type Cause } from './causes';
import { compareDialog, compareSchedule, compareTeams, type Difference } from './compare';
import { readOldCapture } from './old-capture';
import { oldSchedulePage } from './old-schedule';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

const WORDS = { t: createTranslator({ locale: 'pl', messages, namespace: 'schedule' }), r: createTranslator({ locale: 'pl', messages, namespace: 'rounds' }) } as unknown as Words;

async function newPages(t: TestDb, slug: string) {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
  const { id, name, theme, locale, timeZone, formatPreset: format, settings, status } = row;
  const schedule = buildView(await listSchedule(t.db, id), {
    format, locale, timeZone, name, theme, captainsSchedule: settings.scheduling.method === 'captain', base: `/${slug}`, streamUrl: null,
  });
  const season = teamsSeason({ rows: await readTeams(t.db, id), schedule, model: null, status, coaches: false });
  return { id, schedule, teams: teamDirectory(season, locale).map((team) => ({ ...team, ...teamPage(season, WORDS, team.id) })) };
}

async function differences(t: TestDb, root: string, slug: string) {
  const capture = readOldCapture(root, slug);
  const now = await newPages(t, slug);
  const out: Difference[] = [...compareTeams(capture, now.teams), ...compareSchedule(capture, now.schedule)];
  const cards = now.schedule.season.byId;
  const oldCards = oldSchedulePage(capture).flatMap((s) => s.cards);
  for (const card of oldCards) {
    const detail = await readMatchDetail(t.db, now.id, card.id);
    // Letnia's old dialog looked for games where there are none; its documents are compared all the same.
    if (cards.has(card.id) && detail) out.push(...compareDialog(capture, card, cards.get(card.id)!, detail, { asScoped: true }));
    else out.push({ kind: 'dialog missing', what: card.id, id: card.id, old: true, now: false });
  }
  return { capture, now, oldCards, found: out.map((d) => ({ ...d, cause: causeOf(d, capture) })) };
}

const report: string[] = [];
function addToReport(slug: string, found: (Difference & { cause: Cause | null })[]) {
  report.push(`\n## ${slug}\n`);
  for (const kind of [...new Set(found.map((d) => d.kind))]) {
    const ofKind = found.filter((d) => d.kind === kind);
    report.push(`\n### ${kind} (${ofKind.length})\n`);
    for (const d of ofKind) report.push(`- ${d.what}: old ${JSON.stringify(d.old)}, new ${JSON.stringify(d.now)}. ${d.cause ? CAUSES[d.cause] : 'UNEXPLAINED'}`);
  }
}

function parity(slugs: string[], root: string, source: () => string[], published: string[]) {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, source(), { anonymize: false, prune: false, publishedDirs: published });
  }, 300_000);
  afterAll(async () => {
    await t.close();
    if (process.env.PARITY_REPORT && report.length) writeFileSync(process.env.PARITY_REPORT, report.join('\n'));
  });

  it.each(slugs)('%s: every difference from the old pages is explained', async (slug) => {
    const { oldCards, found, now } = await differences(t, root, slug);
    addToReport(slug, found);
    expect(found.filter((d) => !d.cause)).toEqual([]);
    // The comparison had something to compare.
    expect(now.teams.length).toBeGreaterThan(10);
    expect(oldCards.length).toBeGreaterThan(10);
  }, 120_000);

  // Terminarz and both teams' pages say the same day, the same address and the same teams. The day itself is checked against the
  // statistics' counted games. Two games of Letnia were never given a start: the statistics count 0, and the planned day stays.
  it.each(slugs)('%s: a finished match stands on the day of its first counted game, a walkover on the day it was set for', async (slug) => {
    const { id, teams, schedule: { season } } = await newPages(t, slug);
    const planned = new Map((await listSchedule(t.db, id)).matches.map((m) => [m.id, m.scheduledAt]));
    const first = new Map<string, number>();
    for (const g of deriveModel(buildDataset((await loadTournamentInput(id, t.db))!)).games) first.set(g.matchId, Math.min(first.get(g.matchId) ?? Infinity, g.start * 1000));
    const day = (at: number | null) => (at === null ? null : dayKey(at, season.timeZone));
    const done = season.matches.filter((m) => m.status === 'done');
    const expected = done.map((m) => [m.slug, day(first.get(m.id) || (planned.get(m.id) ? Date.parse(planned.get(m.id)!) : null))]);
    expect(done.map((m) => [m.slug, day(m.at)])).toEqual(expected);
    const shown = teams.flatMap((team) => team.matches.rest.filter((m) => m.status === 'done').map((m) => [m.place, m.when, team.slug]));
    const listed = done.flatMap((m) => [m.a, m.b].map((id) => [{ kind: 'match', id: m.slug }, m.at === null ? '' : formatDate(m.at, 'dayNumeric', season), season.teams.get(id!)!.slug]));
    const sorted = (list: unknown[]) => list.map((x) => JSON.stringify(x)).sort();
    expect(sorted(shown)).toEqual(sorted(listed));
    if (slug === 'wiosenna') expect(expected).toContainEqual(['sparta-orzechowo-vs-siusiaczki', '2026-06-23']);
    if (slug === 'pdl-s2') expect(expected).toContainEqual(['late-gaming-vs-ks-bystra', '2026-10-26']);
  });
}

/** Wiosenna as it stood at noon of a day: what was finished later is still to be played. */
async function wiosennaOn(t: TestDb, date: string) {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, 'wiosenna'));
  const rows = await listSchedule(t.db, row.id);
  const later = (iso: string | null) => iso !== null && iso > `${date}T10:00:00.000Z`;
  const back = { status: 'scheduled', scoreA: null, scoreB: null, winnerTeamId: null, forfeitTeamId: null, completedAt: null, firstGameAt: null } as const;
  return buildView({ ...rows, matches: rows.matches.map((m) => (m.status === 'completed' && later(m.completedAt) ? { ...m, ...back } : m)) }, {
    format: row.formatPreset, locale: 'pl', timeZone: row.timeZone, name: '', theme: row.theme, captainsSchedule: true, base: '/wiosenna', streamUrl: null,
  });
}

describe('Wiosenna while a walkover of 26 June, given on 12 June, was already there', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, [join(FIXTURES, 'wiosenna')], { anonymize: false, prune: false, publishedDirs: [FIXTURES] });
  }, 300_000);
  afterAll(() => t.close());

  it.each([['2026-06-13', '2026-06-14'], ['2026-06-16', '2026-06-16'], ['2026-06-20', '2026-06-21']])('on %s the next match is that of %s, on the open page and for polling', async (today, next) => {
    const view = await wiosennaOn(t, today);
    const { next: at } = liveOf(view);
    expect(at && dayKey(at, 'Europe/Warsaw')).toBe(next);
    expect(view.opening!.days!.map((d) => d.key)).toContain(next);
  });
});

describe('the published fixtures', () => {
  parity(['pdl-s2', 'wiosenna'], FIXTURES, () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)), [FIXTURES]);
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  parity(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], CAPTURES ?? '', () => [CAPTURES!], CAPTURES ? [join(CAPTURES, 'published'), FIXTURES] : []);
});
