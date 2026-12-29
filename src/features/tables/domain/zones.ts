// A table in parts: the teams that share what waits for them stand together under its name. Pure.

import type { CutLine } from '@/features/formats';

/** `rows[from..to)` of the table; `line` says where they go, null for the rest that nothing is said of. */
export interface Zone { line: CutLine | null; from: number; to: number }

export function zonesOf(rows: number, lines: readonly CutLine[]): Zone[] {
  const zones: Zone[] = [];
  let from = 0;
  for (const line of lines) {
    const to = Math.min(line.after, rows);
    if (to > from) { zones.push({ line, from, to }); from = to; }
  }
  if (from < rows) zones.push({ line: null, from, to: rows });
  return zones;
}
