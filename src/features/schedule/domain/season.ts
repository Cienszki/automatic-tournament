// The tournament's matches as the schedule and the match window see them: one shape for every page,
// with what follows from the other matches (the round's name, the match a team comes from, a replay's
// original, a team's record). Nothing here knows what time it is: a page is stored until its data
// changes. Pure.

import { bracketRounds, nobodyPlayed, type BracketRound } from '@/features/formats';
import type { DateContext } from '@/platform/format';
import { withSlugs } from './group-slugs';
import { playedAt } from './played-at';
import type { CasterRow, GroupRow, MatchKind, MatchRow, ScheduleFormat, ScheduleRows, StageKind, StageRow, TeamRow } from './rows';

export type Side = 'a' | 'b';
export const SIDES: readonly Side[] = ['a', 'b'];
export type MatchState = 'upcoming' | 'live' | 'done' | 'bye';

/** Where a team comes from into a slot of a bracket: the winner or the loser of an earlier match. */
export interface Feeder { matchId: string; result: 'winner' | 'loser' }
/** `name` null: a caster without a nickname, whom the pages call just that. */
export interface MatchCaster { name: string | null; streamUrl: string | null; isMain: boolean }

export interface SeasonMatch {
  id: string;
  /** Its address: the slug it was given, else its id. */
  slug: string;
  stageId: string;
  stageKind: StageKind;
  kind: MatchKind;
  groupId: string | null;
  round: number;
  matchday: number | null;
  /** Team ids; null: not known yet. */
  a: string | null;
  b: string | null;
  bestOf: number;
  status: MatchState;
  /** When it is played, or was (`playedAt`), in epoch milliseconds; null while nobody agreed on a time. */
  at: number | null;
  /** The organizer's last day for it, said while it has no time. */
  deadline: number | null;
  /** When its result came, or its time: the order of a round's finished matches. */
  end: number;
  /** Null until it has started. */
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
  /** The team that gave the match up, or null. */
  forfeitTeamId: string | null;
  /** The match this one replaces, and the match that replaced this one. */
  replaces: string | null;
  replacedBy: string | null;
  /** A bracket match's round; null elsewhere. */
  bracket: BracketRound | null;
  position: number;
  side: string | null;
  feeders: Record<Side, Feeder | null>;
  nextWinner: string | null;
  nextLoser: string | null;
  /** The new time a captain proposed for a match that already has one. */
  proposedAt: number | null;
  /** The team whose captain waits for an answer to a proposed time, the first one or a new one. */
  askedBy: string | null;
  casters: MatchCaster[];
  /** The players who come in for somebody. */
  standins: { teamId: string; name: string }[];
}

/** Decided without a game: a team gave it up, or neither came (0:0). */
export const isWalkover = (m: Pick<SeasonMatch, 'forfeitTeamId' | 'status' | 'winnerId' | 'scoreA' | 'scoreB'>): boolean =>
  m.forfeitTeamId !== null || (m.status === 'done' && m.winnerId === null && nobodyPlayed(m.scoreA ?? 0, m.scoreB ?? 0));

export interface Season extends DateContext {
  format: ScheduleFormat;
  /** Every match but the cancelled ones. */
  matches: readonly SeasonMatch[];
  byId: ReadonlyMap<string, SeasonMatch>;
  teams: ReadonlyMap<string, TeamRow>;
  /** With each group's address: `/tables/<slug>`. */
  groups: readonly (GroupRow & { slug: string })[];
  stages: readonly StageRow[];
}

export interface SeasonOptions extends DateContext {
  format: ScheduleFormat;
  /** Whether the captains set the times (`tournaments.settings.scheduling.method`). */
  captainsSchedule: boolean;
}

const ms = (iso: string | null) => (iso ? Date.parse(iso) : null);

/**
 * When a match is played. A finished one stands on the day of its games. A match to come has a time only when it is more than a placeholder; where
 * the captains set the times, only once both teams are known and have agreed. A new time waiting for
 * an answer leaves an agreed one standing.
 */
function timeOf(m: MatchRow, captains: boolean, timeZone: string, proposal: { originalAt: string | null } | undefined): number | null {
  if (m.status === 'bye') return null;
  if (m.status === 'completed') return ms(playedAt(m, timeZone));
  if (m.status !== 'scheduled') return ms(m.scheduledAt);
  if (m.scheduleState === 'unscheduled') return null;
  if (captains) {
    const agreed = m.scheduleState === 'confirmed' || (proposal !== undefined && proposal.originalAt !== null);
    if (!agreed || !m.teamAId || !m.teamBId) return null;
  }
  return ms(m.scheduledAt);
}

const STATES: Record<Exclude<MatchRow['status'], 'void'>, MatchState> = { scheduled: 'upcoming', live: 'live', completed: 'done', bye: 'bye' };

/** Who won: as stored, else the higher score; null for a draw, or a match that is not over. */
function winnerOf(m: MatchRow): string | null {
  if (m.status === 'bye') return m.winnerTeamId ?? m.teamAId ?? m.teamBId;
  if (m.status !== 'completed') return null;
  if (m.winnerTeamId) return m.winnerTeamId;
  const [a, b] = [m.scoreA ?? 0, m.scoreB ?? 0];
  return a === b ? null : a > b ? m.teamAId : m.teamBId;
}

/** The main caster first; with none marked, whoever took the match first. */
function castersOf(rows: readonly CasterRow[]): MatchCaster[] {
  const main = rows.find((c) => c.isMain) ?? rows[0];
  const line = (c: CasterRow) => ({ name: c.name, streamUrl: c.streamUrl, isMain: c === main });
  return main ? [line(main), ...rows.filter((c) => c !== main).map(line)] : [];
}

function by<T extends { matchId: string }>(rows: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) out.set(r.matchId, [...(out.get(r.matchId) ?? []), r]);
  return out;
}

export function buildSeason(rows: ScheduleRows, { format, captainsSchedule, locale, timeZone }: SeasonOptions): Season {
  const real = rows.matches.filter((m): m is MatchRow & { status: Exclude<MatchRow['status'], 'void'> } => m.status !== 'void');
  const stages = new Map(rows.stages.map((s) => [s.id, s]));
  const rounds = new Map(rows.stages.filter((s) => s.kind === 'bracket').flatMap((s) => [
    ...bracketRounds(real.filter((m) => m.stageId === s.id).map((m) => ({ id: m.id, side: m.bracketSide, round: m.round, nextWinnerMatchId: m.nextWinnerMatchId })), s.roundNames),
  ]));
  const replacedBy = new Map(real.flatMap((m) => (m.replacesMatchId ? [[m.replacesMatchId, m.id] as const] : [])));
  const feeders = new Map<string, Feeder>();
  for (const m of real) {
    if (m.nextWinnerMatchId && m.nextWinnerSlot) feeders.set(`${m.nextWinnerMatchId}:${m.nextWinnerSlot}`, { matchId: m.id, result: 'winner' });
    if (m.nextLoserMatchId && m.nextLoserSlot) feeders.set(`${m.nextLoserMatchId}:${m.nextLoserSlot}`, { matchId: m.id, result: 'loser' });
  }
  const [casters, proposals, standins] = [by(rows.casters), by(rows.proposals), by(rows.standins)];
  const matches = real.map((m): SeasonMatch => {
    const status = STATES[m.status];
    const proposal = proposals.get(m.id)?.[0];
    const at = timeOf(m, captainsSchedule, timeZone, proposal);
    const scored = status === 'live' || status === 'done';
    const proposedAt = proposal && status === 'upcoming' && at !== null ? ms(proposal.proposedAt) : null;
    return {
      id: m.id, slug: m.slug ?? m.id, stageId: m.stageId, stageKind: stages.get(m.stageId)?.kind ?? 'round_robin', kind: m.kind,
      groupId: m.groupId, round: m.round, matchday: m.matchday, a: m.teamAId, b: m.teamBId, bestOf: m.bestOf, status,
      at, deadline: status === 'upcoming' && at === null ? ms(m.deadlineAt) : null, end: ms(m.completedAt) ?? at ?? 0,
      scoreA: scored ? m.scoreA ?? 0 : null, scoreB: scored ? m.scoreB ?? 0 : null, winnerId: winnerOf(m), forfeitTeamId: status === 'done' ? m.forfeitTeamId : null,
      replaces: m.replacesMatchId, replacedBy: replacedBy.get(m.id) ?? null,
      bracket: rounds.get(m.id) ?? null, position: m.bracketPosition ?? 0, side: m.bracketSide,
      feeders: { a: feeders.get(`${m.id}:a`) ?? null, b: feeders.get(`${m.id}:b`) ?? null }, nextWinner: m.nextWinnerMatchId, nextLoser: m.nextLoserMatchId,
      proposedAt: proposedAt === at ? null : proposedAt, askedBy: status === 'upcoming' ? proposal?.teamId ?? null : null,
      casters: castersOf(casters.get(m.id) ?? []),
      standins: (standins.get(m.id) ?? []).map((s) => ({ teamId: s.teamId, name: s.nickname.trim() })),
    };
  });
  return {
    format, locale, timeZone, matches, byId: new Map(matches.map((m) => [m.id, m])), teams: new Map(rows.teams.map((t) => [t.id, t])),
    groups: withSlugs([...rows.groups].sort((a, b) => (a.tier ?? 99) - (b.tier ?? 99) || a.position - b.position || (a.id < b.id ? -1 : 1))), stages: [...rows.stages].sort((a, b) => a.position - b.position),
  };
}

export const won = (m: SeasonMatch, side: Side): boolean => m.status === 'done' && !!m[side] && m.winnerId === m[side];
export const lost = (m: SeasonMatch, side: Side): boolean => m.status === 'done' && !!m.winnerId && m.winnerId !== m[side];
/** A result that counts nowhere, because the match was played again. */
export const isReplayed = (m: SeasonMatch): boolean => m.status === 'done' && m.replacedBy !== null;

/** Swiss: a team's record in series before the match's round; null in its first round, and in another format. */
export function recordBefore(season: Season, m: SeasonMatch, side: Side): { won: number; lost: number } | null {
  const id = m[side];
  if (m.stageKind !== 'swiss' || !id) return null;
  const before = season.matches.filter((x) => (x.a === id || x.b === id) && x.stageId === m.stageId && x.round < m.round
    && (x.status === 'done' || x.status === 'bye') && !isReplayed(x) && x.kind !== 'showmatch');
  const wins = before.filter((x) => x.winnerId === id).length;
  return before.length ? { won: wins, lost: before.length - wins } : null;
}

const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Every match with a time, in the order they are played: what the match window's arrows follow. */
export function matchesInOrder(season: Season): SeasonMatch[] {
  return season.matches.filter((m) => m.status !== 'bye' && m.at !== null).sort((a, b) => a.at! - b.at! || a.position - b.position || text(a.id, b.id));
}

/** The matches played before and after one, across days and rounds; null at either end, or for a match without a time. */
export function neighbours(season: Season, id: string): { prev: SeasonMatch | null; next: SeasonMatch | null } {
  const list = matchesInOrder(season);
  const i = list.findIndex((m) => m.id === id);
  return { prev: list[i - 1] ?? null, next: i < 0 ? null : list[i + 1] ?? null };
}

/** The match an address names: its slug, else its id (the addresses from before the slugs). */
export function matchAt(season: Season, address: string): SeasonMatch | null {
  return season.matches.find((m) => m.slug === address) ?? season.byId.get(address) ?? null;
}
