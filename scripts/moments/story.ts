// A tournament's whole story in time, read off its rows: when each match really began and ended,
// when each game was played, and when sign-ups opened and closed and the draw was published.
// The cut (cut.ts) reads these times to decide what had happened at a moment. Pure.
//
// Ported from the prototype's season rules (src/app/prototype/navigation/_shared/season/world.ts,
// fixtures/moments.ts), adapted to database rows. The prototype also invents an ending where the
// data stops early; this does not: a moment the data does not reach is refused (moments.ts).

import type { GameRow, MatchRow, TournamentRows } from './rows';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** A game's real start and end. */
export interface GameTimes { start: number; end: number }

export interface MatchTimes {
  /** The date people see: the stored one, or the first game's when the match was moved. Null when never set. */
  at: number | null;
  start: number;
  end: number;
}

export interface RegistrationWindow {
  opens: number;
  closes: number;
  /** When groups and pairings are published; before it there are only signed-up teams. */
  draw: number;
}

export interface Story {
  games: ReadonlyMap<string, GameTimes>;
  /** The games of each match, in the order they were played. */
  gamesOf: ReadonlyMap<string, GameRow[]>;
  matches: ReadonlyMap<string, MatchTimes>;
  window: RegistrationWindow;
  /** The first moment a match began (byes left out); Infinity without matches. */
  firstMatch: number;
  /** Times at which something changes, sorted. */
  events: number[];
}

const time = (value: Date | string | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(t) ? t : null;
};

/** A game whose length was never stored is taken as forty minutes. */
const DEFAULT_GAME_SECONDS = 40 * 60;

/**
 * Real game times. Letnia has games whose start was never stored: they are placed one after
 * another from the match's date, four minutes in and ten minutes apart.
 */
function gameTimes(rows: TournamentRows): { games: Map<string, GameTimes>; gamesOf: Map<string, GameRow[]> } {
  const matchDate = new Map(rows.matches.map((m) => [m.id, time(m.scheduledAt) ?? time(m.completedAt) ?? 0]));
  const byMatch = new Map<string, GameRow[]>();
  for (const g of rows.games) byMatch.set(g.matchId, [...(byMatch.get(g.matchId) ?? []), g]);
  const games = new Map<string, GameTimes>();
  for (const [matchId, list] of byMatch) {
    list.sort((a, b) => a.number - b.number);
    let next = (matchDate.get(matchId) ?? 0) + 4 * MINUTE;
    for (const g of list) {
      const length = (g.durationSeconds ?? DEFAULT_GAME_SECONDS) * 1000;
      const start = time(g.startedAt) ?? next;
      games.set(g.id, { start, end: start + length });
      next = start + length + 10 * MINUTE;
    }
    list.sort((a, b) => games.get(a.id)!.start - games.get(b.id)!.start || a.number - b.number);
  }
  return { games, gamesOf: byMatch };
}

/**
 * When a match was really played. Captains move matches without telling the site, so a first game
 * far from the stored date wins over it (rounded down to a quarter of an hour).
 */
export function matchTimes(m: Pick<MatchRow, 'scheduledAt' | 'completedAt'>, games: readonly GameTimes[]): MatchTimes {
  const first = games[0]?.start;
  let at = time(m.scheduledAt);
  if (first !== undefined && (at === null || Math.abs(first - at) > 3 * HOUR)) at = Math.floor(first / (15 * MINUTE)) * 15 * MINUTE;
  const completed = time(m.completedAt);
  const start = first !== undefined ? Math.min(first, Math.max(at ?? first, first - 2 * HOUR)) : at ?? completed ?? 0;
  const last = games.length ? Math.max(...games.map((g) => g.end)) : undefined;
  if (last !== undefined) return { at, start, end: Math.max(last, start + MINUTE) };
  const recorded = completed !== null && at !== null && completed > at && completed - at < 12 * HOUR ? completed : null;
  return { at, start, end: recorded ?? start + 70 * MINUTE };
}

/** The local wall-clock time of a moment, "HH:MM". */
function localTime(at: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(at);
}

/**
 * Sign-ups and the draw. The stored dates where they make sense; otherwise (Letnia has none) the
 * teams' own sign-up times: open an hour before the first, closed an hour after the last.
 */
export function registrationWindow(rows: TournamentRows, firstMatch: number): RegistrationWindow {
  const reg = rows.tournament.settings.registration;
  const signed = rows.teams.map((t) => t.registeredAt.getTime()).filter((t) => t < firstMatch).sort((a, b) => a - b);
  const latest = firstMatch - 2 * DAY;
  const stored = time(reg.closesAt);
  const fallback = signed.length ? signed[signed.length - 1] + HOUR : firstMatch - 10 * DAY;
  // A stored date that most teams signed up after was extended without telling the site.
  const believable = stored !== null && stored < firstMatch && firstMatch - stored < 60 * DAY &&
    signed.filter((t) => t <= stored).length * 3 >= signed.length * 2;
  const closesAt = Math.min(believable ? stored : fallback, latest);
  // "Until midnight of the 16th" is the 15th for people.
  const closes = localTime(closesAt, rows.tournament.timeZone) === '00:00' ? closesAt - MINUTE : closesAt;
  const storedOpens = time(reg.opensAt);
  const opensAt = storedOpens !== null && storedOpens < closes ? storedOpens : (signed[0] ?? closes - 14 * DAY) - HOUR;
  const opens = Math.min(opensAt, closes - 5 * DAY);
  return { opens, closes, draw: Math.min(closes + DAY, firstMatch - 12 * HOUR) };
}

/** Byes end as soon as the stage before them does. */
function settleByes(rows: TournamentRows, times: Map<string, MatchTimes>): void {
  const position = new Map(rows.stages.map((s) => [s.id, s.position]));
  for (const m of rows.matches) {
    if (m.status !== 'bye') continue;
    const mine = position.get(m.stageId) ?? 0;
    const before = rows.matches
      .filter((x) => x.status !== 'bye' && (position.get(x.stageId) ?? 0) < mine)
      .reduce((t, x) => Math.max(t, times.get(x.id)!.end), 0);
    times.set(m.id, { at: null, start: before, end: before });
  }
}

/** A match without any date of its own (forfeits of a group) ended when its stage's dated matches did. */
function settleUndated(rows: TournamentRows, times: Map<string, MatchTimes>): void {
  for (const m of rows.matches) {
    const t = times.get(m.id)!;
    if (m.status === 'bye' || t.at !== null) continue;
    const dated = rows.matches.filter((x) => x.stageId === m.stageId && times.get(x.id)!.at !== null);
    if (!dated.length) continue;
    const last = dated.reduce((s, x) => Math.max(s, times.get(x.id)!.end), 0);
    if (t.end > last) times.set(m.id, { at: null, start: last, end: last });
  }
}

export function buildStory(rows: TournamentRows): Story {
  const { games, gamesOf } = gameTimes(rows);
  const matches = new Map<string, MatchTimes>();
  for (const m of rows.matches) {
    // A walkover recorded later (a team disqualified after playing) is a decision, not a game: a
    // match with real games ended when they did.
    const all = gamesOf.get(m.id) ?? [];
    const played = all.some((g) => !g.isForfeit) ? all.filter((g) => !g.isForfeit) : all;
    matches.set(m.id, matchTimes(m, played.map((g) => games.get(g.id)!)));
  }
  settleUndated(rows, matches);
  const firstMatch = Math.min(...rows.matches.filter((m) => m.status !== 'bye').map((m) => matches.get(m.id)!.start));
  settleByes(rows, matches);
  const window = registrationWindow(rows, firstMatch);
  const events = [...new Set([
    window.opens, window.closes, window.draw, ...rows.teams.map((t) => t.registeredAt.getTime()),
    ...[...matches.values()].flatMap((t) => [t.start, t.end]), ...[...games.values()].flatMap((g) => [g.start, g.end]),
  ])].sort((a, b) => a - b);
  return { games, gamesOf, matches, window, firstMatch, events };
}

/** Whether something in the story changes between two moments (either order). */
export function eventBetween(story: Story, a: number, b: number): boolean {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return story.events.some((t) => t > lo && t <= hi);
}
