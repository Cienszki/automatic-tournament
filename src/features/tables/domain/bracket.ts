// The matches a bracket is drawn from: the tournament's own, or before they are there an empty
// bracket of the organizer's size, so that its shape is known from the start. Pure.

import { bracketRounds, isClosedSlot, isOpenSlot, slotCandidates, type BracketAhead } from '@/features/formats';
import type { Season, SeasonMatch } from '@/features/schedule';
import type { TablesShape } from './door';

/** The LAN has four teams: two semifinals of three games and a final of five. */
export const LAN_TEAMS = 4;
const LAN_BEST_OF = { early: 3, final: 5 };

const NOTHING = {
  stageId: '', stageKind: 'bracket', kind: 'regular', groupId: null, matchday: null, a: null, b: null, status: 'upcoming', at: null, deadline: null, end: 0,
  scoreA: null, scoreB: null, winnerId: null, forfeitTeamId: null, replaces: null, replacedBy: null, nextLoser: null, proposedAt: null, askedBy: null, casters: [], standins: [],
} as const satisfies Partial<SeasonMatch>;

/** A single bracket for `teams` (rounded up to a power of two) before anybody is in it. */
export function emptyBracket(teams: number, bestOf: { early: number; final: number }): SeasonMatch[] {
  const rounds = Math.max(1, Math.ceil(Math.log2(Math.max(2, teams))));
  const id = (round: number, position: number) => `empty-${round}-${position}`;
  const list = Array.from({ length: rounds }, (_, r) => Array.from({ length: 2 ** (rounds - r - 1) }, (_unused, i) => ({ round: r + 1, position: i + 1 }))).flat();
  const names = bracketRounds(list.map((m) => ({ id: id(m.round, m.position), side: m.round === rounds ? 'final' : 'upper', round: m.round, nextWinnerMatchId: m.round === rounds ? null : id(m.round + 1, Math.ceil(m.position / 2)) })));
  return list.map((m): SeasonMatch => ({
    ...NOTHING, casters: [], standins: [], id: id(m.round, m.position), slug: '', round: m.round, position: m.position, side: m.round === rounds ? 'final' : 'upper',
    bestOf: m.round === rounds ? bestOf.final : bestOf.early, bracket: names.get(id(m.round, m.position)) ?? null,
    nextWinner: m.round === rounds ? null : id(m.round + 1, Math.ceil(m.position / 2)),
    feeders: m.round === 1 ? { a: null, b: null } : { a: { matchId: id(m.round - 1, m.position * 2 - 1), result: 'winner' }, b: { matchId: id(m.round - 1, m.position * 2), result: 'winner' } },
  }));
}

/** The bracket's matches, round by round; empty for a double bracket nobody has drawn up yet. */
export function bracketMatches(season: Season, { lan, bracket }: TablesShape): SeasonMatch[] {
  const real = season.matches.filter((m) => m.stageKind === 'bracket').sort((a, b) => a.round - b.round || a.position - b.position);
  if (lan) return real.length ? real : emptyBracket(LAN_TEAMS, LAN_BEST_OF);
  if (!bracket) return [];
  if (real.length) return real;
  const bestOf = season.stages.find((s) => s.kind === 'bracket')?.bestOf ?? 3;
  return bracket.type === 'single' && bracket.teams > 1 ? emptyBracket(bracket.teams, { early: bestOf, final: bestOf }) : [];
}

/** A single bracket not drawn up yet: the places that the `sent` teams leave free are its free passes. */
function expected(teams: number, sent: number): BracketAhead['first'] {
  const matches = emptyBracket(Math.max(teams, sent), { early: 1, final: 1 });
  const [first, next] = [matches.filter((m) => m.round === 1), matches.find((m) => m.round === 2)];
  return next?.bracket && first[0].bracket ? { byes: 2 * first.length - sent, round: first[0].bracket, next: next.bracket } : null;
}

/** What a group's lines say of the bracket after it: its size, and how many of its first matches are free passes. `sent`: how many teams the marks send there. */
export function bracketAhead(season: Season, { bracket }: TablesShape, sent: number): BracketAhead | null {
  if (!bracket) return null;
  const upper = season.matches.filter((m) => m.stageKind === 'bracket' && m.side === 'upper');
  if (!upper.length) return { teams: bracket.teams, first: bracket.type === 'single' && sent > 0 ? expected(bracket.teams, sent) : null };
  const first = upper.filter((m) => m.round === 1);
  const next = upper.find((m) => m.round === 2);
  return {
    teams: bracket.teams,
    first: first[0]?.bracket && next?.bracket ? { byes: first.filter((m) => m.status === 'bye').length, round: first[0].bracket, next: next.bracket } : null,
  };
}

/** The most crests an open slot has room for; more teams than that are said by their round. */
const CRESTS = 4;

/** What an open slot of a bracket says: the crests of the teams that can still come, or where a loser comes down from. */
export interface OpenSlot { down: boolean; teams: string[]; from: string }

export function openSlot(byId: ReadonlyMap<string, SeasonMatch>, m: SeasonMatch, side: 'a' | 'b'): OpenSlot | null {
  const feeder = m.feeders[side];
  if (!feeder || !byId.has(feeder.matchId) || !isOpenSlot(m, side)) return null;
  const teams = slotCandidates(byId, m, side) ?? [];
  if (isClosedSlot(byId, m, side)) return null;
  return { down: feeder.result === 'loser', teams: teams.length <= CRESTS ? teams : [], from: feeder.matchId };
}

/**
 * Which matches light up together: by match, the ones its open slots wait for and the ones that wait for
 * its teams. A match with nothing open around it has no entry.
 */
export function nearMatches(matches: readonly SeasonMatch[]): Map<string, string[]> {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const waits = matches.flatMap((m) => (['a', 'b'] as const).flatMap((side) => (openSlot(byId, m, side) ? [{ from: m.feeders[side]!.matchId, to: m.id }] : [])));
  const out = new Map<string, string[]>();
  for (const m of matches) {
    if (!waits.some((w) => w.from === m.id || w.to === m.id)) continue;
    const near = [m.nextWinner, m.nextLoser, ...waits.filter((w) => w.to === m.id).map((w) => w.from)].filter((id): id is string => !!id && byId.has(id));
    out.set(m.id, [...new Set([m.id, ...near])]);
  }
  return out;
}

/** The match a team can still come to next, by team: it lights up with the team's own matches. */
export function nextSlots(matches: readonly SeasonMatch[]): Map<string, string[]> {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const out = new Map<string, string[]>();
  for (const m of matches) for (const side of ['a', 'b'] as const) {
    const from = openSlot(byId, m, side) ? byId.get(m.feeders[side]!.matchId) : undefined;
    for (const team of from ? slotCandidates(byId, m, side) ?? [] : []) if (from!.a === team || from!.b === team) out.set(team, [...(out.get(team) ?? []), m.id]);
  }
  return out;
}
