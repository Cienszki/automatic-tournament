// A team's matches as its page lists them: the next one first, then the played ones, newest first,
// each with its games. A match without a time is not listed: captains set the times, and until both
// agree there is only the organizer's deadline (owner, NAVIGATION.md section 14). The day, the state,
// the result and the next match are the schedule's. Pure; plain JSON.

import { roundName } from '@/features/formats';
import { isDated, isWalkover, kindWords, matchPlace, momentWords, stepName, type SeasonMatch, type Words } from '@/features/schedule';
import type { Place } from '@/features/site';
import type { GameX } from '@/features/stats';
import { formatDate } from '@/platform/format';
import { ROLES, type Season } from './season';

export interface LineupHero { hero: number; name: string }

export interface GameView {
  id: string;
  /** The team's kills, then the rival's. */
  kills: [number, number];
  won: boolean;
  minutes: number;
  /** Five heroes a side, carry first. */
  ours: LineupHero[];
  theirs: LineupHero[];
}

export interface MatchView {
  id: string;
  place: Place;
  /** The rival's id; null while nobody knows it. */
  rival: string | null;
  status: SeasonMatch['status'];
  /** Epoch milliseconds; only for what depends on the time in the browser. */
  at: number | null;
  /** The date of a played match, the day and time of a coming one; empty for a walkover nobody had set a day for. */
  when: string;
  round: string;
  bestOf: number;
  /** The team's score, then the rival's. */
  score: [number, number] | null;
  result: 'won' | 'lost' | 'drawn' | null;
  /** Decided without a game. */
  walkover: boolean;
  games: GameView[];
}

export interface MatchList {
  next: MatchView | null;
  /** Why there is no next match, when the team still plays. */
  waiting: 'undated' | 'unknown' | null;
  /** The played ones, newest first, after any others still to come. */
  rest: MatchView[];
  /** The most any team of the tournament has: every team's list is drawn to its measure, so nothing moves when the team changes. */
  most: { series: number; games: number; withGames: number; inSeries: number };
}

const listed = (m: SeasonMatch) => m.status !== 'bye' && isDated(m);
const plays = (m: SeasonMatch, teamId: string) => m.a === teamId || m.b === teamId;

/** The counted games of each match, in the order they were played. */
export function gamesByMatch(season: Season): Map<string, GameX[]> {
  const out = new Map<string, GameX[]>();
  for (const g of season.model?.games ?? []) out.set(g.matchId, [...(out.get(g.matchId) ?? []), g]);
  for (const list of out.values()) list.sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
  return out;
}

/** The round of a match in words: a bracket's by its name, a Swiss round, a league's matchday; nothing for a group's match, whose group is the team's own. A showmatch, an extra match and a replay say what they are, as on Terminarz. */
export function roundOf({ schedule: { season } }: Season, { t, r }: Words, m: SeasonMatch): string {
  const unusual = kindWords(t, m);
  if (unusual) return unusual;
  if (m.bracket) return roundName(r, m.bracket);
  if (m.stageKind === 'swiss') return stepName(t, { kind: 'round', n: m.round }, season);
  return m.matchday !== null && season.format === 'league' ? stepName(t, { kind: 'matchday', n: m.matchday }, season) : '';
}

/** The day a match was played on, "05.07"; empty when nobody knows it. */
export const dayOf = ({ schedule: { season } }: Season, at: number | null): string => (at === null ? '' : formatDate(at, 'dayNumeric', season));

function lineup(season: Season, game: GameX, teamId: string): LineupHero[] {
  const position = new Map(season.rows.members.map((m) => [m.steamId64, m.position]));
  const order = (pid: string) => { const p = position.get(pid); return p ? ROLES.indexOf(p) : ROLES.length; };
  return game.perfs.filter((p) => p.tid === teamId && p.heroId > 0).sort((a, b) => order(a.pid) - order(b.pid))
    .map((p) => ({ hero: p.heroId, name: p.player?.name ?? '' }));
}

function gameView(season: Season, g: GameX, teamId: string): GameView {
  const radiant = g.radiant === teamId;
  return {
    id: g.id,
    kills: radiant ? [g.radiantKills, g.direKills] : [g.direKills, g.radiantKills],
    won: g.winnerId === teamId,
    minutes: Math.max(1, Math.round(g.duration / 60)),
    ours: lineup(season, g, teamId),
    theirs: lineup(season, g, radiant ? g.dire : g.radiant),
  };
}

interface Context { season: Season; words: Words; games: Map<string, GameX[]> }

function matchView({ season, words, games }: Context, m: SeasonMatch, teamId: string): MatchView {
  const home = m.a === teamId;
  const done = m.status === 'done';
  const own = games.get(m.id) ?? [];
  return {
    id: m.id, place: matchPlace(m), rival: home ? m.b : m.a, status: m.status, at: m.at, bestOf: m.bestOf, round: roundOf(season, words, m),
    score: m.scoreA === null || m.scoreB === null ? null : home ? [m.scoreA, m.scoreB] : [m.scoreB, m.scoreA],
    when: done || m.at === null ? dayOf(season, m.at) : momentWords(m.at, season.schedule.season),
    result: !done ? null : m.winnerId === teamId ? 'won' : m.winnerId === null && !isWalkover(m) ? 'drawn' : 'lost',
    walkover: isWalkover(m) && own.length === 0,
    games: own.map((g) => gameView(season, g, teamId)),
  };
}

/** Whether a team without a set match still plays: its match has no time yet, or its rival is not known. */
function waitingFor(season: Season, teamId: string): MatchList['waiting'] {
  if (!season.drawn || season.over) return null;
  const status = season.teamById.get(teamId)?.status;
  if (status === 'banned' || status === 'eliminated' || status === 'rejected') return null;
  if (season.schedule.season.matches.some((m) => plays(m, teamId) && m.status === 'upcoming')) return 'undated';
  // Swiss rounds are paired one after another; groups and leagues know all their matches from the draw.
  return season.rows.stages.some((s) => s.kind === 'swiss' && s.status === 'active') ? 'unknown' : null;
}

function mostOf(season: Season, games: Map<string, GameX[]>): MatchList['most'] {
  const most = { series: 1, games: 0, withGames: 0, inSeries: 1 };
  const matches = season.schedule.season.matches.filter(listed);
  for (const { id } of season.rows.teams) {
    const mine = matches.filter((m) => plays(m, id));
    const counts = mine.map((m) => games.get(m.id)?.length ?? 0);
    const ahead = mine.some((m) => m.status !== 'done') ? 1 : 0;
    most.series = Math.max(most.series, mine.length - ahead);
    most.games = Math.max(most.games, counts.reduce((s, n) => s + n, 0));
    most.withGames = Math.max(most.withGames, counts.filter(Boolean).length);
    most.inSeries = Math.max(most.inSeries, ...counts);
  }
  return most;
}

export function teamMatches(season: Season, words: Words, teamId: string): MatchList {
  const { season: { matches }, nextOf } = season.schedule;
  const games = gamesByMatch(season);
  const mine = matches.filter((m) => listed(m) && plays(m, teamId));
  const next = mine.find((m) => m.status === 'live') ?? nextOf.get(teamId) ?? null;
  const time = (m: SeasonMatch) => m.at ?? m.end;
  const later = mine.filter((m) => m.status !== 'done' && m !== next).sort((a, b) => time(a) - time(b));
  const played = mine.filter((m) => m.status === 'done').sort((a, b) => time(b) - time(a) || (a.id < b.id ? 1 : -1));
  const view = (m: SeasonMatch) => matchView({ season, words, games }, m, teamId);
  return { next: next && view(next), waiting: next ? null : waitingFor(season, teamId), rest: [...later, ...played].map(view), most: mostOf(season, games) };
}
