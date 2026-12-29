// A bracket read through its links (each match names the match its winner and its loser go to), so
// single and double elimination, wildcard rounds, byes and a third-place match need no case of
// their own.

import type { ContestMatch } from './contest';

/** Several teams share a place when nothing decided between them: the losers of both semi-finals are 3 to 4. */
export interface PlacedTier { from: number; to: number; teamIds: string[] }

export interface Bracket {
  matches: ContestMatch[];
  byId: Map<string, ContestMatch>;
  /** The one match nothing follows, or the one before it that made it needless; null when there is no such match, or more than one. */
  final: ContestMatch | null;
}

const isThirdPlace = (m: ContestMatch) => m.bracketSide === 'third_place';
export const teamsOf = (m: ContestMatch): string[] => [m.teamAId, m.teamBId].filter((id): id is string => id !== null);

/** The matches the bracket consists of: the regular ones, each played again standing as its rematch. What the organizer adds beside them counts nowhere (src/lib/match-flags.ts). */
function bracketMatches(stageMatches: readonly ContestMatch[]): ContestMatch[] {
  const valid = stageMatches.filter((m) => m.status !== 'void');
  const rematches = new Map(valid.flatMap((m) => (m.kind === 'rematch' && m.replacesMatchId ? [[m.replacesMatchId, m] as const] : [])));
  return valid.filter((m) => m.kind === 'regular').map((m) => {
    const played = rematches.get(m.id);
    return played ? { ...m, teamAId: played.teamAId, teamBId: played.teamBId, status: played.status, winnerTeamId: played.winnerTeamId } : m;
  });
}

/** The match that decided the title when the last one is a grand-final reset nobody needs: its winner had not lost before. */
function beforeReset(matches: readonly ContestMatch[], last: ContestMatch): ContestMatch | null {
  const before = matches.find((m) => m.nextWinnerMatchId === last.id && m.bracketSide === 'final');
  if (last.bracketSide !== 'final' || last.status === 'completed' || before?.status !== 'completed') return null;
  return matches.some((m) => before.winnerTeamId !== null && lostIn(m).includes(before.winnerTeamId)) ? null : before;
}

/** A stage's bracket, from its matches. */
export function readBracket(stageMatches: readonly ContestMatch[]): Bracket {
  const all = bracketMatches(stageMatches);
  const ids = new Set(all.map((m) => m.id));
  const ends = all.filter((m) => !(m.nextWinnerMatchId && ids.has(m.nextWinnerMatchId)) && !isThirdPlace(m));
  const last = ends.length === 1 ? ends[0] : null;
  const decided = last && beforeReset(all, last);
  const matches = decided ? all.filter((m) => m !== last) : all;
  return { matches, byId: new Map(matches.map((m) => [m.id, m])), final: decided ?? last };
}

const next = (b: Bracket, id: string | null) => (id ? b.byId.get(id) ?? null : null);

/** Whether whoever goes on from this match can still reach the final. The match for third place leads nowhere. */
function leadsToFinal(b: Bracket, m: ContestMatch | null): boolean {
  const seen = new Set<string>();
  for (let at = m; at && !seen.has(at.id); at = next(b, at.nextWinnerMatchId)) {
    if (at === b.final) return true;
    seen.add(at.id);
  }
  return false;
}

const lostIn = (m: ContestMatch): string[] => (m.status === 'completed' ? teamsOf(m).filter((id) => id !== m.winnerTeamId) : []);

/** The teams that cannot win the bracket any more. */
export function eliminated(b: Bracket): Set<string> {
  return new Set(b.matches.filter((m) => !leadsToFinal(b, next(b, m.nextLoserMatchId))).flatMap(lostIn));
}

/**
 * The teams of a bracket whose field is complete; null while a place in it waits for a team that no
 * match of it sends (so a team outside it may still come in).
 */
export function fieldOf(b: Bracket): Set<string> | null {
  const fed = new Map<string, number>();
  for (const m of b.matches) {
    for (const id of [m.nextWinnerMatchId, m.nextLoserMatchId]) if (id) fed.set(id, (fed.get(id) ?? 0) + 1);
  }
  const open = b.matches.some((m) => teamsOf(m).length + (fed.get(m.id) ?? 0) + (m.status === 'bye' ? 1 : 0) < 2);
  return open || !b.matches.length ? null : new Set(b.matches.flatMap(teamsOf));
}

/** How many matches a match's winner still plays, the final included. */
function distance(b: Bracket, m: ContestMatch): number {
  let steps = 0;
  for (let at: ContestMatch | null = m; at && at !== b.final && steps <= b.matches.length; at = next(b, at.nextWinnerMatchId)) steps++;
  return steps;
}

/**
 * The bracket's final places, best first; empty until the final is won. The later a team went out,
 * the higher it stands; teams that went out at the same step share their places. The list ends
 * before the first step that is not played out.
 */
export function bracketPlaces(b: Bracket): PlacedTier[] {
  const winner = b.final?.status === 'completed' ? b.final.winnerTeamId : null;
  if (!b.final || !winner) return [];
  const third = b.matches.find(isThirdPlace);
  const steps = new Map<number, ContestMatch[]>();
  for (const m of b.matches) {
    if (m === b.final || m === third || m.status === 'bye' || next(b, m.nextLoserMatchId)) continue;
    const d = distance(b, m);
    steps.set(d, [...(steps.get(d) ?? []), m]);
  }
  const ordered = [...steps].sort(([a], [z]) => a - z).map(([, list]) => list);
  const thirds = third ? [third.winnerTeamId ? [third.winnerTeamId] : null, third.winnerTeamId ? lostIn(third) : null] : [];
  const lost = ordered.map((list) => (list.every((m) => m.status === 'completed') ? list.flatMap(lostIn) : null));
  return tiersOf([[winner], lostIn(b.final), ...thirds, ...lost]);
}

/** Numbers the tiers from first place; stops at the first one that is not known. */
export function tiersOf(tiers: readonly (readonly string[] | null)[]): PlacedTier[] {
  const out: PlacedTier[] = [];
  const seen = new Set<string>();
  let from = 1;
  for (const tier of tiers) {
    if (!tier) break;
    const teamIds = tier.filter((id) => !seen.has(id));
    if (!teamIds.length) continue;
    teamIds.forEach((id) => seen.add(id));
    out.push({ from, to: from + teamIds.length - 1, teamIds });
    from += teamIds.length;
  }
  return out;
}
