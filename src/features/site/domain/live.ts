// What is live in a tournament, in the few words every page needs (ADR-16): the matches being
// played with their scores, and when the next one starts. The page is drawn with it, and the live
// endpoint (/api/v1/live) answers with the same shape, so the two are compared to know whether the
// page is out of date. Pure; the schedule builds it from its matches (`liveOf`).

export interface LiveTeam { name: string; tag: string | null; logoUrl: string | null; score: number }

export interface LiveMatch {
  /** Its address: `/<tournament>/matches/<id>`. */
  id: string;
  teams: [LiveTeam, LiveTeam];
  /** The game being played: the one after the finished ones. */
  game: number;
  bestOf: number;
  /** Where to watch it. */
  stream: string | null;
}

export interface LiveState {
  /** In the order they started; empty when nothing is played. */
  matches: LiveMatch[];
  /** When the next match starts, in epoch milliseconds; null when no time is agreed. */
  next: number | null;
}

/** A match to come whose time is agreed, as the phone's bar shows it. Its words are the server's: they do not change. */
export interface ComingMatch {
  id: string;
  at: number;
  /** "śr 20:00". */
  when: string;
  /** "środa 23 grudnia, 20:00". */
  whenLong: string;
  /** Null: nobody knows yet who. */
  teams: [ComingTeam | null, ComingTeam | null];
}
export interface ComingTeam { id: string; name: string; tag: string | null; logoUrl: string | null }

/** What the phone's bar says while nothing is live, before anybody's clock and team are known. */
export interface Ahead {
  /** When the sign-ups end, in epoch milliseconds; null when they are closed or have no end. */
  closes: number | null;
  /** The next match, then the next one of each team that has a later one, by time. */
  matches: ComingMatch[];
}

export type Soon = { kind: 'signups'; closes: number } | { kind: 'next'; match: ComingMatch; mine: boolean };

/** What the bar has at `now` for a visitor of `team`: the end of the sign-ups, else their own next match, else the next one. */
export function soonOf({ closes, matches }: Ahead, team: string | null, now: number): Soon | null {
  if (closes !== null && now < closes) return { kind: 'signups', closes };
  const mine = team ? matches.find((m) => m.teams.some((t) => t?.id === team)) : undefined;
  const match = mine ?? matches[0];
  // One that nobody started is no longer the next, as for the live endpoint.
  return match && now <= match.at + ASK_AFTER ? { kind: 'next', match, mine: match === mine } : null;
}

/** The time left until `at`, counted as Terminarz and Drużyny do beside the bar (`untilStart`, `useUntil`): the nearest day, under a day and a half hours. */
export function timeLeft(at: number, now: number): { unit: 'days' | 'hours'; n: number } {
  const hours = (at - now) / 3_600_000;
  return hours >= 36 ? { unit: 'days', n: Math.round(hours / 24) } : { unit: 'hours', n: Math.max(1, Math.round(hours)) };
}

/** The page asks from a quarter before the next match, and gives up on one that nobody started. */
export const ASK_BEFORE = 15 * 60_000;
export const ASK_AFTER = 3 * 3_600_000;

/** What a page drawn with this state shows of it: another key, another page. */
export const liveKey = ({ matches, next }: LiveState): string =>
  JSON.stringify([next, ...matches.map((m) => [m.id, ...m.teams.map((t) => t.score)])]);

/** How long until it is worth asking what is live: 0 now, null not today (the page is asked again by then). */
export function askIn({ matches, next }: LiveState, now: number): number | null {
  if (matches.length) return 0;
  if (next === null || now > next + ASK_AFTER) return null;
  const wait = next - ASK_BEFORE - now;
  return wait <= 0 ? 0 : wait < 24 * 3_600_000 ? wait : null;
}
