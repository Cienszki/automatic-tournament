// How the Terminarz of a tournament whose captains set the times is cut into pages. The days are
// irregular, so a page is a week, Monday to Sunday; a week with more matches than one screen reads
// well is shared out into two or three pages of whole days, as even as they can be. So a new time
// changes only its own week's pages. Pure.

export interface DayOf<T> { key: string; at: number; matches: T[] }

/** The most matches a page shows at a comfortable size. */
export const PAGE_MATCHES = 11;
const DAY = 24 * 3_600_000;

/** Monday of a day's week, both as day keys (`2026-06-24` gives `2026-06-22`). */
export function mondayOf(key: string): string {
  const noon = Date.parse(`${key}T12:00:00Z`);
  return new Date(noon - ((new Date(noon).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

const count = <T>(days: readonly DayOf<T>[]) => days.reduce((n, d) => n + d.matches.length, 0);
const most = <T>(cut: readonly DayOf<T>[][]) => Math.max(...cut.map(count));

/** Every way to cut the days into that many runs, the first run shortest first. */
function cuts<T>(days: DayOf<T>[], parts: number): DayOf<T>[][][] {
  if (parts < 2) return [[days]];
  return Array.from({ length: days.length - parts + 1 }, (_, i) => i + 1)
    .flatMap((i) => cuts(days.slice(i), parts - 1).map((rest) => [days.slice(0, i), ...rest]));
}

/** A week's days in as few pages as `PAGE_MATCHES` allows, cut where they come out most even. */
function pagesOfWeek<T>(week: DayOf<T>[]): DayOf<T>[][] {
  const parts = Math.min(week.length, Math.ceil(count(week) / PAGE_MATCHES));
  return cuts(week, parts).reduce((best, cut) => (most(cut) < most(best) ? cut : best));
}

/** Days in order, as pages. */
export function dayPages<T>(days: readonly DayOf<T>[]): DayOf<T>[][] {
  const weeks = new Map<string, DayOf<T>[]>();
  for (const day of days) weeks.set(mondayOf(day.key), [...(weeks.get(mondayOf(day.key)) ?? []), day]);
  return [...weeks.values()].flatMap(pagesOfWeek);
}
