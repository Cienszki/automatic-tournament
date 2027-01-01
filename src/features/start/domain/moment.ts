// What Start's moment says (NAVIGATION.md section 15, "Typografia"): sign-ups, the draw, a live match, the
// champion, the visitor's own next match or the season's. The page holds what the data alone knows
// (`Moments`); the browser adds the clock, the live scores and the visitor's team (`momentNow`). With none of
// them the same function gives the server's page, so the two begin with the same words. Pure.

import type { LiveMatch, LiveState } from '@/features/site';
import type { MomentLine } from './lines';

export interface SigningUp {
  /** The last teams that signed up, newest first. */
  latest: string[];
  count: number;
  /** The organizer's limit; null without one. */
  places: number | null;
}

export interface Champion { team: string; final: { id: string; score: string; loser: string } | null }

export interface Moments {
  /** Until the first matches are paired. `closes` null: closed, or nobody said when they end. */
  before: (SigningUp & { open: boolean; closes: number | null; closesWords: string | null }) | null;
  live: MomentLine[];
  champion: Champion | null;
  next: MomentLine[];
}

export interface LiveNow { line: MomentLine; score: [number, number]; game: number }

export type Moment =
  | ({ kind: 'registration'; closes: number | null; closesWords: string | null } & SigningUp)
  | ({ kind: 'draw' } & SigningUp)
  | ({ kind: 'live'; others: LiveNow[] } & LiveNow)
  | { kind: 'next'; line: MomentLine; /** The visitor's own team plays it. */ ours: boolean }
  | ({ kind: 'champion' } & Champion);

/** Who looks: their clock and team; both null in the server's page. */
export interface Looking { now: number | null; team: string | null; live: LiveState | null }

/** The server's own page: no clock, nobody in particular. */
export const NOBODY: Looking = { now: null, team: null, live: null };

/** A match nobody has started this long after its time is not the next one (the live endpoint gives up then too). */
const LATE = 3 * 3_600_000;

/** A live match with its last scores. One the page does not know yet keeps the names the answer gave it. */
function liveNow({ live, next }: Moments, m: LiveMatch): LiveNow {
  const [a, b] = m.teams;
  const known = [...live, ...next].find((x) => x.id === m.id);
  const line = known ?? {
    id: m.id, teams: [null, null], names: [a.name, b.name], fits: [a.name.length, b.name.length], status: 'live', bestOf: m.bestOf, at: null, day: null, time: null, date: '',
    score: [a.score, b.score], won: null, notes: [], context: '', longDate: null, stream: m.stream,
  } satisfies MomentLine;
  return { line, score: [a.score, b.score], game: m.game };
}

const fromPage = (line: MomentLine): LiveNow => {
  const score = line.score ?? [0, 0];
  return { line, score, game: Math.min(line.bestOf, score[0] + score[1] + 1) };
};

export function momentNow(moments: Moments, { now, team, live }: Looking): Moment | null {
  const { before, champion, next } = moments;
  if (before) {
    const { open, closes, closesWords, ...signedUp } = before;
    return open && (closes === null || now === null || now < closes) ? { kind: 'registration', closes, closesWords, ...signedUp } : { kind: 'draw', ...signedUp };
  }
  const on = live ? live.matches.map((m) => liveNow(moments, m)) : moments.live.map(fromPage);
  const [first, ...others] = on;
  if (first) return { kind: 'live', ...first, others };
  if (champion) return { kind: 'champion', ...champion };
  const ahead = next.filter((m) => now === null || m.at === null || now < m.at + LATE);
  const mine = team ? ahead.find((m) => m.at !== null && m.teams.includes(team)) : undefined;
  const line = mine ?? ahead[0];
  return line ? { kind: 'next', line, ours: line === mine } : null;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const two = (n: number) => String(n).padStart(2, '0');

/** The time left as the moment writes it: whole days, then a clock; null once it has come. */
export function timeLeftNow(to: number, now: number): { days: number } | { clock: string } | null {
  const left = Math.floor((to - now) / 1000);
  if (left <= 0) return null;
  const days = Math.floor((left * 1000) / DAY);
  if (days > 1) return { days };
  const [h, m, s] = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];
  return { clock: h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}` };
}

/** How far a match is: null when it is time. */
export function untilNow(at: number, now: number): { unit: 'minutes' | 'hours' | 'days'; n: number } | null {
  const left = at - now;
  if (left <= 0) return null;
  if (left < HOUR) return { unit: 'minutes', n: Math.max(1, Math.round(left / 60_000)) };
  return left < 36 * HOUR ? { unit: 'hours', n: Math.round(left / HOUR) } : { unit: 'days', n: Math.round(left / DAY) };
}
