// A tournament's whole story, from the bundle: teams, players, every match with the time it began
// and ended, every game, and (where the real data stops before the end) an invented ending. A
// Season (season.ts) is this story cut at a moment. Pure.

import type { StatsDataset } from '@/features/stats';
import { PERF_NUM_FIELDS } from '@/features/stats/domain/types';
import type { Place } from '../places';
import type { Bundle, BundleGroup, BundleMember, BundleStage, TournamentSlug } from '../types';
import { continueSeason } from '../fixtures/continue';
import { extraMatches } from '../fixtures/extras';
import { registrationWindow, type RegistrationWindow } from '../fixtures/moments';
import { uniqueSlugs } from './slugs';

export const ROLES = ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'] as const;
export type Role = (typeof ROLES)[number];
const ROLE_OF: Record<string, Role> = { carry: 'Carry', mid: 'Mid', offlane: 'Offlane', soft_support: 'Soft Support', hard_support: 'Hard Support' };

export interface Player {
  /** Steam id: the same id as in the stats model. */
  id: string;
  slug: string;
  name: string;
  teamId: string;
  role: Role | null;
  substitute: boolean;
  avatar: string | null;
  mmr: number | null;
  /** [heroId, games, wins] in public games. */
  recentHeroes: [number, number, number][];
  allHeroes: [number, number, number][];
  place: Place;
}

export interface Team {
  id: string;
  slug: string;
  name: string;
  tag: string | null;
  logoUrl: string | null;
  motto: string | null;
  status: string;
  captainDiscord: string | null;
  seedMmr: number | null;
  totalMmr: number;
  /** The group of the first stage. */
  group: Group | null;
  /** The current line-up, carry first. */
  players: Player[];
  coach: string | null;
  registeredAt: number;
  place: Place;
}

export interface Group {
  id: string;
  slug: string;
  name: string;
  stageId: string;
  tier: number | null;
  color: string | null;
  medalUrl: string | null;
  highlights: BundleGroup['highlights'];
  place: Place;
}

export interface WorldGame {
  id: string;
  number: number;
  start: number;
  end: number;
  radiant: string;
  dire: string;
  radiantWin: boolean;
  radiantKills: number;
  direKills: number;
}

/** Where a bracket slot's team comes from. */
export interface Feeder { matchId: string; result: 'winner' | 'loser' }

export interface WorldMatch {
  id: string;
  slug: string;
  stageId: string;
  stageKind: BundleStage['kind'];
  groupId: string | null;
  round: number;
  matchday: number | null;
  kind: Bundle['matches'][number]['kind'];
  replacesMatchId: string | null;
  a: string | null;
  b: string | null;
  feederA: Feeder | null;
  feederB: Feeder | null;
  bestOf: number;
  bye: boolean;
  /** The date people see; null when it was never set. */
  at: number | null;
  start: number;
  end: number;
  scoreA: number;
  scoreB: number;
  winnerId: string | null;
  forfeitTeamId: string | null;
  forfeit: boolean;
  side: string | null;
  position: number;
  code: string | null;
  nextWinner: { matchId: string; slot: 'a' | 'b' } | null;
  nextLoser: { matchId: string; slot: 'a' | 'b' } | null;
  lqStage: 'A' | 'B' | 'F' | 'P' | null;
  lqSlot: string | null;
  games: WorldGame[];
  /** Made up by the fixture that continues the season; not in the database. */
  invented: boolean;
  place: Place;
}

export interface World {
  slug: TournamentSlug;
  bundle: Bundle;
  timeZone: string;
  stages: BundleStage[];
  groups: Group[];
  groupById: ReadonlyMap<string, Group>;
  groupBySlug: ReadonlyMap<string, Group>;
  teams: Team[];
  teamById: ReadonlyMap<string, Team>;
  teamBySlug: ReadonlyMap<string, Team>;
  players: Player[];
  playerById: ReadonlyMap<string, Player>;
  /** In order of time. */
  matches: WorldMatch[];
  matchById: ReadonlyMap<string, WorldMatch>;
  matchBySlug: ReadonlyMap<string, WorldMatch>;
  /** Matches another match replaced (a replay): shown dimmed, counted nowhere. */
  replaced: ReadonlySet<string>;
  /** Every game that can be shown, invented ones included. */
  dataset: StatsDataset;
  /** Times at which something changes, sorted. */
  events: number[];
  registration: RegistrationWindow;
}

export type MatchDraft = Omit<WorldMatch, 'slug' | 'place' | 'feederA' | 'feederB'>;

const MIN = 60_000;
const HOUR = 60 * MIN;

const KILLS = 3 + PERF_NUM_FIELDS.indexOf('kills');

/** Kills of each side of every game, read off the performances. */
export function killsByGame(ds: StatsDataset): [number, number][] {
  const out: [number, number][] = ds.games.map(() => [0, 0]);
  for (const row of ds.perfs) {
    const g = ds.games[row[0]];
    out[row[0]][row[2] === g.dire ? 1 : 0] += row[KILLS] as number;
  }
  return out;
}

/** Letnia has games whose start was never stored: they are placed one after another from the match's date. */
function withStarts(ds: StatsDataset, bundle: Bundle): StatsDataset {
  if (ds.games.every((g) => g.start > 0)) return ds;
  const dates = new Map(bundle.matches.map((m) => [m.id, m.scheduledAt ?? m.completedAt ?? 0]));
  const used = new Map<string, number>();
  const games = ds.games.map((g) => {
    if (g.start > 0) return g;
    const from = used.get(g.matchId) ?? Math.round((dates.get(g.matchId) ?? 0) / 1000) + 240;
    used.set(g.matchId, from + g.duration + 600);
    return { ...g, start: from };
  });
  return { ...ds, games };
}

function worldGames(ds: StatsDataset): Map<string, WorldGame[]> {
  const kills = killsByGame(ds);
  const out = new Map<string, WorldGame[]>();
  ds.games.forEach((g, i) => {
    const list = out.get(g.matchId) ?? [];
    list.push({
      id: g.id, number: 0, start: g.start * 1000, end: (g.start + g.duration) * 1000, radiant: g.radiant, dire: g.dire, radiantWin: g.radiantWin,
      radiantKills: kills[i][0], direKills: kills[i][1],
    });
    out.set(g.matchId, list);
  });
  for (const list of out.values()) list.sort((x, y) => x.start - y.start).forEach((g, i) => { g.number = i + 1; });
  return out;
}

/**
 * When a match was really played. Captains move matches without telling the site, so a first game
 * far from the stored date wins over it (rounded down to a quarter of an hour).
 */
function timesOf(m: Bundle['matches'][number], games: WorldGame[]): { at: number | null; start: number; end: number } {
  const first = games[0]?.start;
  let at = m.scheduledAt;
  if (first !== undefined && (at === null || Math.abs(first - at) > 3 * HOUR)) at = Math.floor(first / (15 * MIN)) * 15 * MIN;
  const start = first !== undefined ? Math.min(first, Math.max(at ?? first, first - 2 * HOUR)) : at ?? m.completedAt ?? 0;
  const lastGame = games.at(-1)?.end;
  if (lastGame !== undefined) return { at, start, end: Math.max(lastGame, start + MIN) };
  const recorded = m.completedAt !== null && at !== null && m.completedAt > at && m.completedAt - at < 12 * HOUR ? m.completedAt : null;
  return { at, start, end: recorded ?? start + 70 * MIN };
}

function realDrafts(bundle: Bundle, games: Map<string, WorldGame[]>): MatchDraft[] {
  const stage = new Map(bundle.stages.map((s) => [s.id, s]));
  return bundle.matches.map((m) => {
    const mine = games.get(m.id) ?? [];
    return {
      id: m.id, stageId: m.stageId, stageKind: stage.get(m.stageId)?.kind ?? 'round_robin', groupId: m.groupId, round: m.round, matchday: m.matchday,
      kind: m.kind, replacesMatchId: m.replacesMatchId, a: m.a, b: m.b, bestOf: m.bestOf, bye: m.status === 'bye', ...timesOf(m, mine),
      scoreA: m.scoreA ?? 0, scoreB: m.scoreB ?? 0, winnerId: m.winnerId ?? winnerOf(m), forfeitTeamId: m.forfeitTeamId, forfeit: m.forfeitScope !== null || m.forfeitTeamId !== null,
      side: m.bracketSide, position: m.bracketPosition ?? 0, code: m.code && /^[A-Z0-9]{1,6}$/.test(m.code) ? m.code : null,
      nextWinner: m.nextWinner, nextLoser: m.nextLoser, lqStage: m.lqStage, lqSlot: m.lqSlot, games: mine, invented: false,
    };
  });
}

function winnerOf(m: { a: string | null; b: string | null; scoreA: number | null; scoreB: number | null }): string | null {
  if (m.scoreA === null || m.scoreB === null || m.scoreA === m.scoreB) return null;
  return m.scoreA > m.scoreB ? m.a : m.b;
}

/** Byes end as soon as the stage before them does, whenever the import says they were recorded. */
function settleByes(drafts: MatchDraft[], stages: BundleStage[]): void {
  const pos = new Map(stages.map((s) => [s.id, s.position]));
  for (const m of drafts) {
    if (!m.bye) continue;
    const before = drafts.filter((x) => !x.bye && (pos.get(x.stageId) ?? 0) < (pos.get(m.stageId) ?? 0)).reduce((t, x) => Math.max(t, x.end), 0);
    m.at = null;
    m.start = before;
    m.end = before;
  }
}

/** A dated match without a date of its own (forfeits of a group) ended when its group did. */
function settleUndated(drafts: MatchDraft[]): void {
  for (const m of drafts) {
    if (m.bye || m.at !== null) continue;
    const dated = drafts.filter((x) => x.stageId === m.stageId && x.at !== null);
    if (!dated.length) continue;
    const last = dated.reduce((t, x) => Math.max(t, x.end), 0);
    if (m.end > last) { m.start = last; m.end = last; }
  }
}

function peopleOf(bundle: Bundle, groupById: Map<string, Group>) {
  const teamSlug = uniqueSlugs(bundle.teams, (t) => t.name, (t) => t.id);
  const firstStage = [...bundle.stages].sort((a, b) => a.position - b.position)[0];
  const members = new Map<string, BundleMember[]>();
  for (const m of bundle.members) if (!m.left) members.set(m.teamId, [...(members.get(m.teamId) ?? []), m]);
  const order = (m: BundleMember) => { const i = ROLES.indexOf(ROLE_OF[m.position ?? '']); return (m.kind === 'substitute' ? 10 : 0) + (i < 0 ? 5 : i); };
  const teams = bundle.teams.map((t): Team => {
    const slug = teamSlug.get(t)!;
    const mine = (members.get(t.id) ?? []).sort((a, b) => order(a) - order(b));
    const roster = mine.filter((m) => m.kind !== 'coach');
    const playerSlug = uniqueSlugs(roster, (m) => m.nickname, (m) => m.id);
    const players = roster.map((m): Player => ({
      id: m.steamId64 ?? m.id, slug: playerSlug.get(m)!, name: m.nickname, teamId: t.id, role: ROLE_OF[m.position ?? ''] ?? null, substitute: m.kind === 'substitute',
      avatar: m.avatarUrl, mmr: m.mmr, recentHeroes: m.recentHeroes, allHeroes: m.allHeroes, place: { kind: 'player', team: slug, id: playerSlug.get(m)! },
    }));
    const groupId = bundle.groupTeams.find((g) => g.teamId === t.id && groupById.get(g.groupId)?.stageId === firstStage?.id)?.groupId;
    return {
      id: t.id, slug, name: t.name, tag: t.tag, logoUrl: t.logoUrl, motto: t.motto, status: t.status, captainDiscord: t.captainDiscord, seedMmr: t.seedMmr,
      totalMmr: players.filter((p) => !p.substitute).reduce((s, p) => s + (p.mmr ?? 0), 0), group: (groupId && groupById.get(groupId)) || null, players,
      coach: mine.find((m) => m.kind === 'coach')?.nickname ?? null, registeredAt: t.registeredAt, place: { kind: 'team', id: slug },
    };
  });
  return teams;
}

/** The readable part of a match's address. Bracket matches keep their code: it never gives a result away. */
function finishMatches(drafts: MatchDraft[], teamById: ReadonlyMap<string, Team>): WorldMatch[] {
  const sorted = [...drafts].sort((x, y) => (x.at ?? x.end) - (y.at ?? y.end) || x.round - y.round || (x.id < y.id ? -1 : 1));
  const name = (id: string | null) => (id ? teamById.get(id)?.slug ?? id : 'bye');
  const slugs = uniqueSlugs(sorted, (m) => (m.stageKind === 'bracket' ? `playoffs-${m.code ?? `${m.side ?? 'r'}-${m.round}-${m.position}`}` : `${name(m.a)}-vs-${name(m.b)}`), (m) => m.id);
  const feeders = new Map<string, Feeder>();
  for (const m of sorted) {
    if (m.nextWinner) feeders.set(`${m.nextWinner.matchId}:${m.nextWinner.slot}`, { matchId: m.id, result: 'winner' });
    if (m.nextLoser) feeders.set(`${m.nextLoser.matchId}:${m.nextLoser.slot}`, { matchId: m.id, result: 'loser' });
  }
  return sorted.map((m): WorldMatch => ({
    ...m, slug: slugs.get(m)!, feederA: feeders.get(`${m.id}:a`) ?? null, feederB: feeders.get(`${m.id}:b`) ?? null, place: { kind: 'match', id: slugs.get(m)! },
  }));
}

export function buildWorld(bundle: Bundle): World {
  const real = withStarts(JSON.parse(bundle.dataset) as StatsDataset, bundle);
  const groupSlug = uniqueSlugs(bundle.groups, (g) => g.name, (g) => g.id);
  const groups = bundle.groups.map((g): Group => ({
    id: g.id, slug: groupSlug.get(g)!, name: g.name, stageId: g.stageId, tier: g.tier, color: g.color, medalUrl: g.medalUrl, highlights: g.highlights,
    place: { kind: 'group', id: groupSlug.get(g)! },
  }));
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const teams = peopleOf(bundle, groupById);
  const teamById = new Map(teams.map((t) => [t.id, t]));

  const drafts = realDrafts(bundle, worldGames(real));
  settleUndated(drafts);
  const { drafts: all, stages, dataset } = continueSeason({ bundle, drafts, dataset: real, teams });
  // The continuation gives some real but unplayed matches games of their own.
  const games = worldGames(dataset);
  for (const m of all) if (!m.games.length) m.games = games.get(m.id) ?? [];
  settleByes(all, stages);
  all.push(...extraMatches(bundle, all));

  const matches = finishMatches(all, teamById);
  const registration = registrationWindow(bundle, Math.min(...matches.filter((m) => !m.bye).map((m) => m.start)));
  const events = [...new Set([registration.draw, ...matches.flatMap((m) => [m.start, m.end, ...m.games.flatMap((g) => [g.start, g.end])])])].sort((a, b) => a - b);
  const players = teams.flatMap((t) => t.players);
  return {
    slug: bundle.slug, bundle, timeZone: bundle.timeZone, stages, groups, groupById, groupBySlug: new Map(groups.map((g) => [g.slug, g])),
    teams, teamById, teamBySlug: new Map(teams.map((t) => [t.slug, t])), players, playerById: new Map(players.map((p) => [p.id, p])),
    matches, matchById: new Map(matches.map((m) => [m.id, m])), matchBySlug: new Map(matches.map((m) => [m.slug, m])),
    replaced: new Set(matches.flatMap((m) => (m.replacesMatchId ? [m.replacesMatchId] : []))), dataset, events, registration,
  };
}
