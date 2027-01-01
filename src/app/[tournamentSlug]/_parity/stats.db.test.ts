// @vitest-environment node
// Every page of Statystyki, Rankingi and the season's totals show the numbers the old site published,
// for the imported tournaments: the two published fixtures in CI, and the four full captures where they
// are on disk. The old numbers are made by the old site's own builder, run on the captured documents
// (old-stats.ts); where the site's published payload was kept too, the two are the same.
//
// The hub drew everything from one payload, so its parity has two halves: the payloads differ only in
// what REPAIRS lists, each with its cause; and a page drawn from the old payload with those repairs
// equals the page drawn from ours, value by value.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  achievementsView, buildOverview, chronicleView, collectionView, computeTournament, deriveModel, dossierView, draftView, eloView, fingerprintsView, heroesView, heroName, labView, leadersView,
  matchupsView, metaView, overviewView, pastView, rankingsView, recordsView, seasonSummary, stocksView, storiesView, teamOfTheWeekView, tiersView, twinsView,
  type Model, type StatsDataset, type StatsLinks,
} from '@/features/stats';
import { loadTournamentInput } from '@/features/stats/queries';
import { datasetDifferences, differenceKinds } from '@/features/stats/testing/dataset-diff';
import { tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { runImport } from '../../../../scripts/import/run';
import { oldDataset, oldRankings, storedRankings, type OldRanking } from './old-stats';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

const LINKS: StatsLinks = { team: () => null, player: () => null, match: (id) => id };

/** Every page's data, and the season's totals. */
const pagesOf = (model: Model, format: string) => ({
  totals: seasonSummary(model, buildOverview(model, format)), overview: overviewView(model, format, LINKS, new Map(), null), rankings: rankingsView(model), leaders: leadersView(model),
  'team-of-the-week': teamOfTheWeekView(model, format), achievements: achievementsView(model), records: recordsView(model, LINKS), chronicle: chronicleView(model, LINKS), stories: storiesView(model),
  lab: labView(model), dossier: dossierView(model, LINKS), stocks: stocksView(model), tiers: tiersView(model), twins: twinsView(model),
  elo: eloView(model, format, LINKS), fingerprints: fingerprintsView(model), collection: collectionView(model),
  heroes: heroesView(model), draft: draftView(model), meta: metaView(model, format), matchups: matchupsView(model),
  'before the first game': pastView([{ name: 'edycja', model }], null, heroName),
});

/** What the import put right, by id: matches, games (with their performances) and players. */
interface Repairs { matches?: readonly string[]; games?: readonly string[]; players?: readonly string[]; /** An account the old payload counted as another person, where the right one has no row in that game. */ accounts?: Record<string, string> }
const JOXXI = '76561198074277210';
const KILDREN = '76561198273949482';
const REPAIRS: Record<string, Repairs> = {
  // Games stored without wards (three) or without one side's numbers (8423006415), taken from OpenDota;
  // one whose labels named no team, so the old builder left it out; and one (8430102930) where a stand-in
  // was stored without a team or a hero, so the old pages counted his game for nobody.
  // Four of them (UNTIMED) have no time of their own. The old pages put them in 1969: a week of its own
  // before the season, and the first games of Elo. Ours have their match's time,
  // which moves some teams' Elo by at most 2.1 points.
  letnia: { games: ['8427125277', '8431558092', '8431678099', '8423006415', '8433022489', '8430102930'] },
  // A best of five stored as 2:0, a series given to Bociarnia Junior by the organizer, and Joxxi's account:
  // the six games on the other one were Kildren's (owner corrections, scripts/import/owner-corrections.json).
  pdl: { matches: ['z8jaivAAINvlU1Wqk78x', '0AxWzOilkXqKGYV6Dqgn'], players: [JOXXI, KILDREN], accounts: { [KILDREN]: JOXXI } },
  'pdl-s2': {},
  // Two games stored under a group match and under the playoff match they were played in, the scores they
  // had spoilt, a draw stored as a win, the final's time, and a stand-in known by two nicknames.
  wiosenna: { matches: ['cxozIoYGO0ViB55POI36', 'HVwwRd87bSFsCzkph25p', 'ub-r1-p3', 'ub-r4-p1'], games: ['8904592446', '8910469903'], players: ['76561198117411098'] },
};

const UNTIMED = ['8427125277', '8431558092', '8431678099', '8430102930'];

/**
 * The old payload with the repairs. Series lost by forfeiting every game are added too: the old builder
 * dropped them by accident, because their games share one id in every match.
 */
function repaired(old: StatsDataset, ours: StatsDataset, { matches = [], games = [], players = [], accounts = {} }: Repairs): StatsDataset {
  const swap = <T extends { id: string }>(from: readonly T[], to: readonly T[], ids: readonly string[]) => [...from.filter((x) => !ids.includes(x.id)), ...to.filter((x) => ids.includes(x.id))];
  const forfeited = ours.matches.filter((m) => !old.matches.some((x) => x.id === m.id)).map((m) => m.id);
  const at = new Map(ours.games.map((g, i) => [g.id, i]));
  const rows = [
    ...old.perfs.filter(([g]) => !games.includes(old.games[g].id)).map(([g, player, ...rest]) => [at.get(old.games[g].id), player, ...rest]),
    ...ours.perfs.filter(([g]) => games.includes(ours.games[g].id)),
  ] as StatsDataset['perfs'];
  const place = new Map(ours.perfs.map(([g, player], i) => [`${g}/${player}`, i]));
  const known = rows.map((r) => (accounts[r[1]] && !place.has(`${r[0]}/${r[1]}`) ? [r[0], accounts[r[1]], ...r.slice(2)] as typeof r : r));
  const pictures = new Map(ours.players.map((p) => [p.id, p.avatar]));
  return {
    ...old, matches: swap(old.matches, ours.matches, [...matches, ...forfeited]),
    players: swap(old.players, ours.players, players).map((p) => ({ ...p, avatar: pictures.get(p.id) })),
    games: swap(old.games, ours.games, games).sort((a, b) => at.get(a.id)! - at.get(b.id)!),
    // Between equals the first one counts, so the rows stand in our order.
    perfs: known.sort((a, b) => place.get(`${a[0]}/${a[1]}`)! - place.get(`${b[0]}/${b[1]}`)!),
  };
}

/**
 * What differs by the way the rows are kept, in every tournament; the hub shows none of it, or shows the
 * better one. `fantasyPoints`: fantasy is counted apart now (WP-16). `avatar`: the picture of 64 pixels
 * instead of 32, or a newer one. `round`, `isPlayoff`, `playoffCode`, `group`: the import fills them in
 * where Letnia's and Wiosenna's documents had none.
 */
const KEPT_OTHERWISE = ['perf *.fantasyPoints', 'player *.avatar', 'match *.round', 'match *.isPlayoff', 'match *.playoffCode', 'group *: only in ours'];

function parity(root: string, slugs: readonly string[], published: string[], folder: (slug: string) => string) {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, slugs.map((s) => join(root, s)), { anonymize: false, prune: false, publishedDirs: published });
  }, 300_000);
  afterAll(() => t.close());

  const both = async (slug: string) => {
    const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
    const ours = computeTournament((await loadTournamentInput(row.id, t.db))!).dataset;
    const old = await oldDataset(root, slug);
    return { format: row.formatPreset, startsAt: row.startsAt!, ours, old, repairs: repaired(old, ours, REPAIRS[slug]) };
  };

  it.each(slugs)('%s: the payload differs from the old one only by the listed repairs', async (slug) => {
    const { ours, old, repairs } = await both(slug);
    const left = Object.keys(differenceKinds(datasetDifferences(ours, repairs))).filter((k) => !KEPT_OTHERWISE.includes(k));
    expect(left).toEqual([]);
    expect(old.games.length).toBeGreaterThan(20);
  }, 120_000);

  it.each(slugs)('%s: every page shows the old numbers', async (slug) => {
    const { format, ours, repairs } = await both(slug);
    const [now, before] = [pagesOf(deriveModel(ours), format), pagesOf(deriveModel(repairs), format)];
    for (const page of Object.keys(now) as (keyof typeof now)[]) expect(now[page], page).toEqual(before[page]);
  }, 120_000);

  it.each(slugs)('%s: no game lies before the tournament', async (slug) => {
    const { format, ours, old, startsAt } = await both(slug);
    // PDL's first games were played up to five days before the start it was stored with.
    const first = startsAt.getTime() / 1000 - 7 * 86400;
    expect(ours.games.filter((g) => g.start < first).map((g) => g.id)).toEqual([]);
    expect(old.games.filter((g) => g.start < first).map((g) => g.id).sort()).toEqual(slug === 'letnia' ? [...UNTIMED].sort() : []);
    if (slug !== 'letnia') return;
    // What their times alone change: the week of 1969 goes, and the ratings move a little.
    const untimed = { ...ours, games: ours.games.map((g) => (UNTIMED.includes(g.id) ? { ...g, start: 0 } : g)) };
    const [now, before] = [deriveModel(ours), deriveModel(untimed)];
    expect([metaView(before, format)[0].key, metaView(now, format)[0].key]).toEqual(['1969-12-29', '2025-08-11']);
    const rated = (m: Model) => new Map(eloView(m, format, LINKS).lines.map((l) => [l.team, l.rating]));
    const moved = [...rated(now)].map(([team, r]) => Math.abs(r - rated(before).get(team)!));
    expect(Math.max(...moved)).toBeGreaterThan(0);
    expect(Math.max(...moved)).toBeLessThan(3);
  }, 120_000);

  // Letnia never had the page. Wiosenna's stored lists count two games twice, and differ by that alone:
  // src/features/stats/season.parity.db.test.ts.
  it.each(slugs.filter((s) => s.startsWith('pdl')))('%s: Rankingi are the old calculator’s lists, entry by entry', async (slug) => {
    const { ours } = await both(slug);
    const name = new Map([...ours.players, ...ours.teams].map((x) => [x.id, x.name]));
    const row = (who: string, points: number, games: number) => [who.trim(), Math.round(points * 1e9) / 1e9, games];
    const now = Object.fromEntries(rankingsView(deriveModel(ours)).map((l) => [l.key.toLowerCase().replace(' ', '-'), l.rows.map((r) => row(name.get(r.id)!, r.points, r.games))]));
    const lists = (rankings: Record<string, OldRanking>) => Object.fromEntries(Object.entries(rankings).map(([key, l]) => [key, l.entries.map((e) => row(e.name, e.avgScore, e.games))]));
    if (slug === 'pdl-s2') {
      expect(lists(await oldRankings(root, slug))).toEqual(now);
      expect(lists(storedRankings(join(root, slug)))).toEqual(now);
      return;
    }
    // PDL's rosters were stored without Steam accounts, so the old calculator could not tell whose almost half
    // of the performances were, and left them out. With the accounts in the documents it gives our lists.
    expect((await oldRankings(root, slug)).teams.gameCount).toBe(618);
    const account = new Map(ours.players.map((p) => [`${p.teamId}/${p.name.trim()}`, p.id]));
    const named = await oldRankings(root, slug, (d) => {
      const [, team] = /teams\/([^/]+)\/players\/[^/]+$/.exec(d.path) ?? [];
      const [, account32] = /performances\/unknown_(\d+)$/.exec(d.path) ?? [];
      const steamId = team ? account.get(`${team}/${String(d.data.nickname).trim()}`) : account32 && String(BigInt(account32) + 76561197960265728n);
      return steamId ? { ...d, data: { ...d.data, steamId } } : d;
    });
    expect(lists(named)).toEqual(now);
  }, 120_000);

  it.each(slugs)('%s: the old numbers are the ones the site published', async (slug) => {
    const file = join(folder(slug), 'stats-dataset.json');
    if (!existsSync(file)) return expect(slug).toBe('letnia');
    const kinds = Object.keys(differenceKinds(datasetDifferences(await oldDataset(root, slug), JSON.parse(readFileSync(file, 'utf8')) as StatsDataset)));
    // The kept payload has the storage tokens taken out of its links.
    expect(kinds.filter((k) => k !== 'team *.logoUrl')).toEqual([]);
  }, 120_000);
}

describe('the published fixtures', () => {
  parity(FIXTURES, ['pdl-s2', 'wiosenna'], [FIXTURES], (slug) => join(FIXTURES, slug, 'published'));
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  const root = CAPTURES ?? '';
  parity(root, ['letnia', 'pdl', 'pdl-s2', 'wiosenna'], [join(root, 'published'), FIXTURES], (slug) => (slug === 'pdl' ? join(root, 'published', slug) : join(FIXTURES, slug, 'published')));
});
