// @vitest-environment node
// The numbers of Drużyny (record, points, MMR, heroes, a player's games) next to the ones of the
// published site: the old section computed them in the browser from the dataset the live site served
// (published/stats-dataset.json) and the team documents, with the formulas of
// ce108a7:src/components/teams-section/data.ts, ported below. Letnia's site served no dataset; its
// numbers are checked against the documents of its games. The matches and the first picks are checked
// against the captured documents of all four.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildView, type Words } from '@/features/schedule';
import { listSchedule } from '@/features/schedule/queries';
import { computeTournament, deriveModel, type Model, type StatsDataset } from '@/features/stats';
import { loadTournamentInput } from '@/features/stats/queries';
import { findPlayer, playerPage, teamDirectory, teamPage, teamsSeason, type Season } from '@/features/teams';
import { readTeams } from '@/features/teams/queries';
import { tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { OWNER_CORRECTIONS } from '../../../../scripts/import/corrections';
import { runImport } from '../../../../scripts/import/run';
import { readOldCapture, type Data, type OldCapture } from './old-capture';
import { capturedFirstPicks, capturedMatches, shownMatches } from './old-games';
import { playersOf } from './old-teams';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

const WORDS: Words = { t: () => '', r: () => '' };
const avg = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
const near = (n: number | null | undefined) => (n === null || n === undefined ? null : Math.round(n * 1e6) / 1e6);

/**
 * The published dataset with what the owner corrected in PDL S1 (scripts/import/owner-corrections.json,
 * pdl-kotwica-joxxi-account and pdl-bociarnia-junior-kildren-left): the account the old site showed as
 * Joxxi, Kotwica's mid, is Kildren of Bociarnia Junior, an offlaner; Joxxi's own two games were played
 * on another account. A score depends on the role, so theirs change, and with them a little the scale
 * of everybody's. The rows are put in the order of ours, which
 * decides between heroes picked equally often.
 */
function published(dataset: StatsDataset, ours: StatsDataset): StatsDataset {
  const corrected = ours.players.filter((p) => p.id === KILDREN || p.id === JOXXI);
  const key = (ds: StatsDataset, r: StatsDataset['perfs'][number]) => `${ds.games[r[0]].id}/${r[1]}`;
  const order = new Map(ours.perfs.map((r, i) => [key(ours, r), i]));
  const perfs = dataset.perfs.map((r) => (order.has(key(dataset, r)) ? r : r.map((x) => (x === KILDREN ? JOXXI : x)) as typeof r));
  return {
    ...dataset, players: [...dataset.players.filter((p) => !corrected.some((c) => c.id === p.id)), ...corrected],
    perfs: perfs.sort((a, b) => order.get(key(dataset, a))! - order.get(key(dataset, b))!),
  };
}
const KILDREN = '76561198273949482';
const JOXXI = '76561198074277210';

async function seasonOf(t: TestDb, slug: string): Promise<{ season: Season; dataset: StatsDataset }> {
  const [row] = await t.db.select().from(tournaments).where(eq(tournaments.slug, slug));
  const { dataset } = computeTournament((await loadTournamentInput(row.id, t.db))!);
  const schedule = buildView(await listSchedule(t.db, row.id), {
    format: row.formatPreset, captainsSchedule: false, locale: row.locale, timeZone: row.timeZone, theme: row.theme, name: row.name, base: `/${slug}`, streamUrl: null,
  });
  return { dataset, season: teamsSeason({ rows: await readTeams(t.db, row.id), schedule, model: deriveModel(dataset), status: row.status, coaches: false }) };
}

/** What the published section showed for a team, from the published dataset. */
function publishedTeam(model: Model, id: string) {
  const x = model.teamById.get(id);
  const own = (x?.games ?? []).flatMap((g) => g.perfs.filter((p) => p.tid === id && Number.isFinite(p.score)));
  return {
    record: x && x.games.length ? [x.wins, x.losses] : null,
    score: near(avg(own.map((p) => p.score))),
    picks: (x?.heroPicks ?? []).slice(0, 4).map((h) => [h.heroId, h.games, h.wins]),
    bansAgainst: (x?.bansAgainst ?? []).slice(0, 4).map((h) => [h.heroId, h.count]),
    bansBy: (x?.bansBy ?? []).slice(0, 4).map((h) => [h.heroId, h.count]),
    games: x?.games.length ?? 0,
    radiant: x?.radiant.games ?? 0,
    length: x?.games.length ? near(x.avg.duration) : null,
    kills: x?.games.length ? near(x.avg.kills) : null,
  };
}

function publishedPlayer(model: Model, steamId: string) {
  const x = model.playerById.get(steamId);
  return {
    score: near(avg((x?.perfs ?? []).map((p) => p.score).filter(Number.isFinite))),
    record: x?.perfs.length ? [x.wins, x.losses] : null,
    heroes: (x?.heroes ?? []).slice(0, 3).map((h) => [h.heroId, h.games, h.wins]),
    games: [...(x?.perfs ?? [])].map((p) => [p.game.id, p.heroId, p.kills, p.deaths, p.assists, near(Number.isFinite(p.score) ? p.score : null)]).sort(),
  };
}

function shownTeams(season: Season) {
  return new Map(teamDirectory(season, 'pl').map((team) => {
    const { style } = teamPage(season, WORDS, team.id);
    return [team.id, {
      record: team.record, score: near(team.score?.value),
      picks: (style?.picks ?? []).map((h) => [h.hero, h.games, h.won]), bansAgainst: (style?.bansAgainst ?? []).map((h) => [h.hero, h.games]), bansBy: (style?.bansBy ?? []).map((h) => [h.hero, h.games]),
      games: style?.games ?? 0, radiant: style?.radiant ?? 0, length: near(style?.length.value), kills: near(style?.kills.value),
    }] as const;
  }));
}

function shownPlayer(season: Season, teamId: string, steamId: string) {
  const page = playerPage(season, WORDS, findPlayer(season, teamId, steamId)!);
  return {
    score: near(page.score?.value), record: page.record, heroes: page.season.map((h) => [h.hero, h.games, h.won]),
    games: page.games.map((g) => [g.id, g.hero, ...g.kda, near(g.points)]).sort(),
  };
}

const members = (season: Season) => season.rows.members.filter((m) => m.kind !== 'coach' && m.leftAt === null && m.steamId64 !== null);

/** The MMR of the players the old page read, added up as its header did; a player without any counts 0. */
const publishedMmr = (capture: OldCapture, teamId: string): number =>
  playersOf(capture, teamId, capture.docs('teams').find((x) => x.id === teamId)!.data).reduce((sum: number, p: Data) => sum + (Number(p.mmr) || 0), 0);

/** All that differs from the captured documents, tournament by tournament. Anything else fails. */
const KNOWN: Record<string, { mmr?: [string, number][]; matches?: string[]; firstPicks?: string[] }> = {
  'pdl-s2': {},
  wiosenna: {
    // Three players' own documents have another number than the team's copy, which the page read; the document counts (SCHEMA.md 7.6).
    mmr: [['Keo Esports', 103], ['Samci Savci', -1], ['SEX', 14]],
    // Two group matches lose the game of a later match, and a match of two games its third (owner corrections).
    matches: ['HVwwRd87bSFsCzkph25p', 'cxozIoYGO0ViB55POI36', 'ub-r1-p3'],
  },
  // Stored 2:0, played 3:1 (owner correction).
  pdl: { matches: ['z8jaivAAINvlU1Wqk78x'] },
  // Documents that name a wrong team or none for a player or a side; the import placed them by the rosters (WP-33b).
  letnia: { matches: ['3nsXHgbRZNL2Bo3w6R18', '7VdHDXHUb0uSjOOiaD9r', 'KWrwrjEWK7yL7r6GOipp', 'o2H30RJvnYByDcM2dINB'], firstPicks: ['Ja w sprawie pumy'] },
};

/** The header's MMR, and Mecze and the first picks of Styl gry, against the captured documents. */
function expectAsCaptured(season: Season, capture: OldCapture) {
  const known = KNOWN[capture.slug];
  const teams = teamDirectory(season, 'pl').map((team) => ({ team, page: teamPage(season, WORDS, team.id) }));
  expect(teams.map(({ team }) => [team.name, (team.mmr?.value ?? 0) - publishedMmr(capture, team.id)]).filter(([, by]) => by !== 0)).toEqual(known.mmr ?? []);
  const lists = teams.map(({ team, page }) => ({ old: capturedMatches(capture, team.id), now: shownMatches(page) }));
  expect(lists.map((l) => l.now.map((m) => m.match))).toEqual(lists.map((l) => l.old.map((m) => m.match)));
  expect(lists.flatMap((l) => l.now).length).toBeGreaterThan(20);
  const other = lists.flatMap(({ old, now }) => now.filter((m, i) => JSON.stringify(m) !== JSON.stringify(old[i])));
  expect([...new Set(other.map((m) => m.match))].sort()).toEqual(known.matches ?? []);
  for (const m of other) {
    const corrected = OWNER_CORRECTIONS.find((c) => c.kind === 'match' && c.matchId === m.match);
    const won = m.games.filter((g) => g.endsWith('W')).length;
    // Whatever moved, the games shown add up to the score, and the score is the owner's or the document's.
    expect(m.score, m.match).toBe(`${won}:${m.games.length - won}`);
    if (!capture.legacy) expect(corrected?.kind === 'match' && [`${corrected.set.scoreA}:${corrected.set.scoreB}`, `${corrected.set.scoreB}:${corrected.set.scoreA}`]).toContain(m.score);
  }
  const picks = teams.map(({ team, page }) => [team.name, page.style?.firstPick ?? { n: 0, of: 0 }, capturedFirstPicks(capture, team.id, page.matches.rest)] as const);
  expect(picks.filter(([, now, old]) => now.n !== old.n || now.of !== old.of).map(([name]) => name)).toEqual(known.firstPicks ?? []);
}

function equalToPublished(root: string, slugs: string[], sources: () => string[], publishedDirs: string[], datasetOf: (slug: string) => string) {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, sources(), { anonymize: false, prune: false, publishedDirs });
  }, 300_000);
  afterAll(() => t.close());

  it.each(slugs)('%s: every team and every player', async (slug) => {
    const { season, dataset } = await seasonOf(t, slug);
    const model = deriveModel(published(JSON.parse(readFileSync(datasetOf(slug), 'utf8')) as StatsDataset, dataset));
    const shown = shownTeams(season);
    expect(shown.size).toBeGreaterThan(10);
    expect(Object.fromEntries(shown)).toEqual(Object.fromEntries([...shown.keys()].map((id) => [id, publishedTeam(model, id)])));
    const people = members(season);
    expect(people.length).toBeGreaterThan(50);
    expect(Object.fromEntries(people.map((m) => [m.id, shownPlayer(season, m.teamId, m.steamId64!)])))
      .toEqual(Object.fromEntries(people.map((m) => [m.id, publishedPlayer(model, m.steamId64!)])));
    expectAsCaptured(season, readOldCapture(root, slug));
  }, 120_000);
}

describe('the published fixtures', () => {
  equalToPublished(FIXTURES, ['pdl-s2', 'wiosenna'], () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)), [FIXTURES], (slug) => join(FIXTURES, slug, 'published', 'stats-dataset.json'));
});

describe.skipIf(!CAPTURES)('Letnia', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, [join(CAPTURES!, 'letnia')], { anonymize: false, prune: false, publishedDirs: [] });
  }, 300_000);
  afterAll(() => t.close());

  it('shows each player the games of the captured documents, and each team the MMR of its players', async () => {
    const { season } = await seasonOf(t, 'letnia');
    const capture = readOldCapture(CAPTURES!, 'letnia');
    const played = capture.docs('matches.games.performances').map(({ path, data }) => ({ game: path.split('/')[3], ...data }) as Data);
    const people = members(season);
    // A document names the player by their entry on a team; one account can have had two.
    const idsOf = (steamId: string) => season.rows.members.filter((m) => m.steamId64 === steamId).map((m) => m.id);
    const documents = people.map((m) => [m.nickname, played.filter((p) => idsOf(m.steamId64!).includes(p.playerId)).map((p) => [p.game, p.heroId ?? 0, p.kills, p.deaths, p.assists].join()).sort()]);
    const shown = people.map((m) => {
      const page = playerPage(season, WORDS, m);
      return [m.nickname, page.games.map((g) => [g.id, g.hero, ...g.kda].join()).sort()];
    });
    expect(shown).toEqual(documents);
    expect(shown.filter(([, games]) => games.length > 0).length).toBeGreaterThan(100);
    expectAsCaptured(season, capture);
  }, 120_000);
});

describe.skipIf(!CAPTURES)('the full captures', () => {
  equalToPublished(CAPTURES ?? '', ['pdl'], () => ['pdl', 'letnia'].map((s) => join(CAPTURES!, s)), CAPTURES ? [join(CAPTURES, 'published'), FIXTURES] : [], (slug) => join(CAPTURES!, 'published', slug, 'stats-dataset.json'));
});
