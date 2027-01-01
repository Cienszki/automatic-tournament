// What the browser makes of the page's data by the visitor's clock and team: which results, which rows of the table,
// which stage is on, how the member's five stand. Apart from the files that make the data, which would bring the
// schedule, the tables and the formats into the page's script: only types are imported here. The moment is in moment.ts.
// Pure.

import type { MatchLine, Results } from './lines';
import type { MemberPlayer } from './member';
import type { ShortTable } from './now';
import type { Stage } from './stages';

const RANK = { live: 0, upcoming: 1, done: 2 } as const;
const SHOWN = 5;

/**
 * What the list shows: on a match day (a match is on, or still to come) that day's matches, live first, then
 * to come, then played; on other days the latest results. `today` null: nobody's clock is known yet, so only
 * a live match tells the day. `besides`: the matches the page shows already.
 */
export function resultsNow({ latest, days }: Results, today: string | null, besides: ReadonlySet<string>): { matchday: boolean; lines: MatchLine[] } {
  const day = today ?? days.find((m) => m.status === 'live')?.day;
  const its = days.filter((m) => m.day === day);
  const matchday = its.some((m) => m.status !== 'done');
  // Played matches come newest first; the days are in the order of time.
  const list = matchday ? its.map((m, i) => [m, m.status === 'done' ? -i : i] as const).sort(([a, i], [b, j]) => RANK[a.status] - RANK[b.status] || i - j).map(([m]) => m) : latest;
  return { matchday, lines: list.filter((m) => !besides.has(m.id)).slice(0, SHOWN) };
}

/** The stages by the visitor's clock: sign-ups whose end has passed are over, whatever the organizer still has to do. */
export const stagesNow = (stages: readonly Stage[], closes: number | null, now: number | null): readonly Stage[] =>
  (closes !== null && now !== null && now >= closes ? stages.map((s) => (s.name.kind === 'registration' && s.state === 'now' ? { ...s, state: 'done' as const } : s)) : stages);

const ROWS = 6;

/** The rows Start shows: the visitor's own table, six rows around their team; else the first six of the first. */
export function shortTable(tables: readonly ShortTable[], team: string | null): Omit<ShortTable, 'id'> {
  const mine = team ? tables.find((t) => t.lines.some((l) => l.team === team)) : undefined;
  const { slug, name, lines } = mine ?? tables[0];
  const at = mine ? lines.findIndex((l) => l.team === team) : 0;
  const from = Math.max(0, Math.min(at - 3, lines.length - ROWS));
  return { slug, name, lines: lines.slice(from, from + ROWS) };
}

/** The five in one line: fourth, second, best, third, fifth by points, the best in the middle; by position before the first game. */
export function lineup(five: readonly MemberPlayer[]): { played: boolean; order: MemberPlayer[] } {
  const played = five.some((p) => p.hero > 0);
  return { played, order: played ? [...five].sort((a, b) => (b.points ?? -1) - (a.points ?? -1)) : [...five] };
}
