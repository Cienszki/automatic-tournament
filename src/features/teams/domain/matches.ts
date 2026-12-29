// A team's matches as its page lists them: the next one first, then the played ones, newest first,
// each with its games. A match without a time is not listed: captains set the times, and until both
// agree there is only the organizer's deadline (owner, NAVIGATION.md section 14). Pure; plain JSON.

import { bracketRounds, type BracketRound } from '@/features/formats';
import type { GameX } from '@/features/stats';
import { ROLES, type MatchRow, type Season } from './season';

/** Dates and rounds in the tournament's words; the server gives them. */
export interface Words {
  /** "05.07" */
  date: (iso: string) => string;
  /** "niedz 05.07, 19:00" */
  when: (iso: string) => string;
  matchday: (n: number) => string;
  round: (n: number) => string;
  bracket: (round: BracketRound) => string;
}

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
  /** The rival's id; null while nobody knows it. */
  rival: string | null;
  status: 'scheduled' | 'live' | 'completed';
  /** ISO; only for what depends on the time in the browser. */
  at: string | null;
  /** The date of a played match, the day and time of a coming one. */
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

const listed = (m: MatchRow) => (m.status === 'completed' || m.status === 'live' || m.status === 'scheduled') && (m.scheduledAt !== null || m.completedAt !== null);
const plays = (m: MatchRow, teamId: string) => m.teamAId === teamId || m.teamBId === teamId;

/** The counted games of each match, in the order they were played. */
export function gamesByMatch(season: Season): Map<string, GameX[]> {
  const out = new Map<string, GameX[]>();
  for (const g of season.model?.games ?? []) out.set(g.matchId, [...(out.get(g.matchId) ?? []), g]);
  for (const list of out.values()) list.sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
  return out;
}

/** The round of a match in words: a bracket's by its name, a Swiss round, a league's matchday; nothing for a group's match, whose group is the team's own. */
export function roundWords(season: Season, words: Words): (m: MatchRow) => string {
  const kindOf = new Map(season.rows.stages.map((s) => [s.id, s.kind]));
  const rounds = new Map<string, BracketRound>();
  for (const s of season.rows.stages.filter((x) => x.kind === 'bracket')) {
    const mine = season.rows.matches.filter((m) => m.stageId === s.id).map((m) => ({ id: m.id, side: m.bracketSide, round: m.round, nextWinnerMatchId: m.nextWinnerMatchId }));
    for (const [id, round] of bracketRounds(mine)) rounds.set(id, round);
  }
  return (m) => {
    const round = rounds.get(m.id);
    if (round) return words.bracket(round);
    if (kindOf.get(m.stageId) === 'swiss') return words.round(m.round);
    return m.matchday !== null && season.format === 'league' ? words.matchday(m.matchday) : '';
  };
}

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

function resultOf([us, them]: [number, number]): MatchView['result'] {
  return us === them ? 'drawn' : us > them ? 'won' : 'lost';
}

interface Context { season: Season; words: Words; games: Map<string, GameX[]>; roundOf: (m: MatchRow) => string }

function matchView({ season, words, games, roundOf }: Context, m: MatchRow, teamId: string): MatchView {
  const home = m.teamAId === teamId;
  const status = m.status === 'live' ? 'live' : m.status === 'completed' ? 'completed' : 'scheduled';
  const score: [number, number] | null = status === 'scheduled' ? null : home ? [m.scoreA ?? 0, m.scoreB ?? 0] : [m.scoreB ?? 0, m.scoreA ?? 0];
  const own = games.get(m.id) ?? [];
  // Teams agree on another day without anyone moving the match, so a played one stands on the day of its games.
  const played = own[0]?.start ? new Date(own[0].start * 1000).toISOString() : null;
  const at = status === 'completed' ? played ?? m.scheduledAt ?? m.completedAt : m.scheduledAt;
  return {
    id: m.id, rival: home ? m.teamBId : m.teamAId, status, at, bestOf: m.bestOf, round: roundOf(m), score,
    when: at ? (status === 'completed' ? words.date(at) : words.when(at)) : '',
    result: status === 'completed' && score ? resultOf(score) : null,
    walkover: m.forfeitTeamId !== null && own.length === 0,
    games: own.map((g) => gameView(season, g, teamId)),
  };
}

/** Whether a team without a set match still plays: its match has no time yet, or its rival is not known. */
function waitingFor(season: Season, teamId: string): MatchList['waiting'] {
  if (!season.drawn || season.over) return null;
  const status = season.teamById.get(teamId)?.status;
  if (status === 'banned' || status === 'eliminated' || status === 'rejected') return null;
  if (season.rows.matches.some((m) => plays(m, teamId) && m.status === 'scheduled')) return 'undated';
  // Swiss rounds are paired one after another; groups and leagues know all their matches from the draw.
  return season.rows.stages.some((s) => s.kind === 'swiss' && s.status === 'active') ? 'unknown' : null;
}

function mostOf(season: Season, games: Map<string, GameX[]>): MatchList['most'] {
  const most = { series: 1, games: 0, withGames: 0, inSeries: 1 };
  const matches = season.rows.matches.filter(listed);
  for (const { id } of season.rows.teams) {
    const mine = matches.filter((m) => plays(m, id));
    const counts = mine.map((m) => games.get(m.id)?.length ?? 0);
    const ahead = mine.some((m) => m.status !== 'completed') ? 1 : 0;
    most.series = Math.max(most.series, mine.length - ahead);
    most.games = Math.max(most.games, counts.reduce((s, n) => s + n, 0));
    most.withGames = Math.max(most.withGames, counts.filter(Boolean).length);
    most.inSeries = Math.max(most.inSeries, ...counts);
  }
  return most;
}

export function teamMatches(season: Season, words: Words, teamId: string): MatchList {
  const games = gamesByMatch(season);
  const context: Context = { season, words, games, roundOf: roundWords(season, words) };
  const mine = season.rows.matches.filter((m) => listed(m) && plays(m, teamId));
  const byTime = (a: MatchRow, b: MatchRow) => ((a.scheduledAt ?? '') < (b.scheduledAt ?? '') ? -1 : 1);
  const ahead = mine.filter((m) => m.status !== 'completed').sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || byTime(a, b));
  // By when it was played: its last game, or the date it was set for (a result can be entered days later).
  const end = new Map(mine.map((m) => [m.id, (games.get(m.id)?.at(-1)?.start ?? 0) * 1000 || Date.parse(m.scheduledAt ?? m.completedAt ?? '')]));
  const played = mine.filter((m) => m.status === 'completed').sort((a, b) => end.get(b.id)! - end.get(a.id)! || (a.id < b.id ? 1 : -1));
  const view = (m: MatchRow) => matchView(context, m, teamId);
  const [next, ...later] = ahead.map(view);
  return { next: next ?? null, waiting: next ? null : waitingFor(season, teamId), rest: [...later, ...played.map(view)], most: mostOf(season, games) };
}
