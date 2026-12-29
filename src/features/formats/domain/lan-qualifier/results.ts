// The stored matches of a LAN qualifier as its engine reads them. A match's part of the qualifier is
// not stored with it: its slot in a group of four and its round say it. Pure.

import { PLACEMENT_ROUNDS, scheduleOf, type LQMatch } from '@/lib/lan-qualifier/engine';

/** A match as this file reads it: a row of `matches`. */
export interface QualifierRow {
  id: string;
  kind: 'regular' | 'tiebreak' | 'rematch' | 'showmatch' | 'other';
  /** Its slot in a group of four (`o1`, `w`…), `tb` for a match that settles a place, null in the Swiss part. */
  code: string | null;
  round: number;
  teamAId: string | null;
  teamBId: string | null;
  status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void';
  scoreA: number | null;
  scoreB: number | null;
  winnerTeamId: string | null;
}

function winnerOf(m: QualifierRow): string | null {
  if (m.winnerTeamId) return m.winnerTeamId;
  const [a, b] = [m.scoreA ?? 0, m.scoreB ?? 0];
  return a === b ? null : a > b ? m.teamAId : m.teamBId;
}

/** `openTeams`: how many teams play the Swiss part, which decides how many rounds it has. */
export function qualifierResults(rows: readonly QualifierRow[], openTeams: number): LQMatch[] {
  const { r, finalStart } = scheduleOf({ groupA: [], groupB: Array.from({ length: openTeams }, String), seed: {}, placementRounds: PLACEMENT_ROUNDS });
  return rows.flatMap((m): LQMatch[] => {
    const a = m.teamAId ?? m.teamBId;
    if (!a || m.status === 'void' || m.kind !== 'regular') return [];
    const slot = (m.code ?? undefined) as LQMatch['slot'];
    // A slot belongs to the seeded four, then to the qualifier's final; the Swiss part's matches have none.
    const stage = slot && slot !== 'tb' ? (m.round < finalStart ? 'A' : 'F') : m.round <= r ? 'B' : 'P';
    const bye = m.status === 'bye';
    const done = bye || m.status === 'completed';
    return [{
      id: m.id, stage, round: m.round, ...(slot ? { slot } : {}), a, b: bye ? null : m.teamBId,
      sa: done ? m.scoreA ?? 0 : 0, sb: done ? m.scoreB ?? 0 : 0, done, winner: !done ? null : bye ? a : winnerOf(m),
    }];
  });
}

/** Who went on from a tie at the Swiss cut: the organizer's own decision, else whoever the qualifier's final was paired with. */
export function sentOn(decided: readonly string[] | null, results: readonly LQMatch[], seededFour: readonly string[]): string[] | null {
  if (decided?.length) return [...decided];
  const finalists = [...new Set(results.filter((m) => m.stage === 'F').flatMap((m) => [m.a, m.b]))].filter((id): id is string => !!id && !seededFour.includes(id));
  return finalists.length === 2 ? finalists : null;
}
