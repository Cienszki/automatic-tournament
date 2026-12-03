// A team's latest results, computed from its matches (nothing derived is stored, ADR-11). Which
// results count, and who won, is the formats feature's decision. Pure.

import { countsForStandings, seriesOutcome, type StandingsMatch } from '@/features/formats';

export type RecentResult = 'W' | 'D' | 'L';

/** Plain columns of a match; times are ISO strings. */
export interface FormMatch extends Omit<StandingsMatch, 'replaced'> {
  replacesMatchId: string | null;
  scheduledAt: string | null;
  completedAt: string | null;
}

/** How many results a team's form shows. */
export const FORM_LENGTH = 5;

const desc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
/** When a result became known: when it was entered, or, without that, the match's date. */
const resultAt = (m: FormMatch) => m.completedAt ?? m.scheduledAt ?? '';

/**
 * Up to five latest results of every team, the newest first. A result counts when it counts in a
 * table (no tiebreaks, showmatches or replayed originals) and the series was played or forfeited:
 * a bye is not a result.
 */
export function recentForm(matches: readonly FormMatch[]): Map<string, RecentResult[]> {
  const replaced = new Set(matches.map((m) => m.replacesMatchId));
  const counted = matches
    .filter((m) => m.status === 'completed' && countsForStandings({ ...m, replaced: replaced.has(m.id) }))
    .sort((a, b) => desc(resultAt(a), resultAt(b)) || b.round - a.round || desc(a.id, b.id));
  const form = new Map<string, RecentResult[]>();
  const add = (teamId: string | null, result: RecentResult) => {
    if (!teamId) return;
    const list = form.get(teamId) ?? [];
    if (list.length < FORM_LENGTH) form.set(teamId, [...list, result]);
  };
  for (const m of counted) {
    const outcome = seriesOutcome(m.scoreA ?? 0, m.scoreB ?? 0);
    add(m.teamAId, outcome === 'draw' ? 'D' : outcome === 'a' ? 'W' : 'L');
    add(m.teamBId, outcome === 'draw' ? 'D' : outcome === 'b' ? 'W' : 'L');
  }
  return form;
}
