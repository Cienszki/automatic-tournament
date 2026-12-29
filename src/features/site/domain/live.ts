// What is live in a tournament, in the few words every page needs (ADR-16): the matches being
// played with their scores, and when the next one starts. The page is drawn with it, and the live
// endpoint (/api/v1/live) answers with the same shape, so the two are compared to know whether the
// page is out of date. Pure; the schedule builds it from its matches (`liveOf`).

export interface LiveTeam { name: string; logoUrl: string | null; score: number }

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
