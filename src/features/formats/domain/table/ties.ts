// Why teams level on points stand as they stand: what each tie-break rule gave them. Pure.

import type { StandingRow, TeamId, TiebreakerValue } from '../ranking/types';

/** What put level teams in this order: a column per tie-break rule, a row per team, best first. */
export interface TieNote {
  rules: TiebreakerValue['rule'][];
  /** `by`: the column that put the team above the next one; null for the last, or where nothing decided. */
  rows: { teamId: TeamId; values: (number | null)[]; by: number | null }[];
}

/** The note of every team level on points with another, by team; nobody before the first match. */
export function tieNotes(rows: readonly StandingRow[]): Map<TeamId, TieNote> {
  const levels = new Map<number, StandingRow[]>();
  for (const r of rows) if (r.record.played > 0) levels.set(r.record.points, [...(levels.get(r.record.points) ?? []), r]);
  const out = new Map<TeamId, TieNote>();
  for (const level of levels.values()) {
    const rules = [...new Set(level.flatMap((r) => r.tiebreakers.map((x) => x.rule)))];
    if (level.length < 2 || !rules.length) continue;
    const values = level.map((r) => rules.map((rule) => r.tiebreakers.find((x) => x.rule === rule)?.value ?? null));
    const note: TieNote = {
      rules,
      rows: level.map((r, i) => {
        const by = i + 1 < values.length ? rules.findIndex((_, k) => values[i][k] !== null && values[i + 1][k] !== values[i][k]) : -1;
        return { teamId: r.teamId, values: values[i], by: by < 0 ? null : by };
      }),
    };
    for (const r of level) out.set(r.teamId, note);
  }
  return out;
}
