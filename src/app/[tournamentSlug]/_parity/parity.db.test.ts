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
import { buildView } from '@/features/schedule';
import { listSchedule, readMatchDetail } from '@/features/schedule/queries';
import { standingsPerGroup } from '@/features/stats';
import { loadTournamentInput } from '@/features/stats/queries';
import { orderTeams } from '@/features/teams';
import { listTeams } from '@/features/teams/queries';
import { tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { runImport } from '../../../../scripts/import/run';
import { causeOf, CAUSES, type Cause } from './causes';
import { compareDialog, compareSchedule, compareTeams, type Difference } from './compare';
import { readOldCapture } from './old-capture';
import { oldSchedulePage } from './old-schedule';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

async function newPages(t: TestDb, slug: string) {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
  const { id, name, theme, locale, timeZone, formatPreset: format, settings } = row;
  return {
    id,
    teams: orderTeams(await listTeams(t.db, id), { league: format === 'league', locale }),
    schedule: buildView(await listSchedule(t.db, id), {
      format, locale, timeZone, name, theme, captainsSchedule: settings.scheduling.method === 'captain', base: `/${slug}`, streamUrl: null,
    }),
  };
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

  it.each(slugs)('%s: the place on a team card is the stats feature’s own', async (slug) => {
    const { id, teams } = await newPages(t, slug);
    const input = (await loadTournamentInput(id, t.db))!;
    const tables = standingsPerGroup(input);
    // A stage's only group (a Swiss field) is not shown on a card.
    const shown = tables.filter((g) => tables.some((other) => other.stageId === g.stageId && other.groupId !== g.groupId));
    const places = shown.flatMap((g) => g.standings.rows.map((r) => [r.teamId, g.groupName, r.place]));
    expect(teams.filter((x) => x.group).map((x) => [x.id, x.group?.name, x.group?.place]).sort()).toEqual(places.sort());
    expect(places.length).toBe(slug === 'pdl-s2' ? 0 : teams.length);
  });
}

describe('the published fixtures', () => {
  parity(['pdl-s2', 'wiosenna'], FIXTURES, () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)), [FIXTURES]);
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  parity(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], CAPTURES ?? '', () => [CAPTURES!], CAPTURES ? [join(CAPTURES, 'published'), FIXTURES] : []);
});
