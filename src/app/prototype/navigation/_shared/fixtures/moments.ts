// FIXTURE: the fixed "now" of each state of the picker, chosen by rule from the tournament's own
// match times, and the invented registration window where the database holds none.

import type { Bundle, StateKey } from '../types';
import type { World, WorldMatch } from '../season/world';
import { dayKey, DAY, HOUR, MINUTE, words } from '../season/time';

export interface RegistrationWindow {
  opens: number;
  closes: number;
  /** When groups and pairings are published; before it there are only signed-up teams. */
  draw: number;
}

const time = (iso: string | null | undefined) => { const x = iso ? Date.parse(iso) : NaN; return Number.isFinite(x) ? x : null; };

/** The stored dates, or (Letnia has none) two weeks that end ten days before the first match. */
export function registrationWindow(bundle: Bundle, firstMatch: number): RegistrationWindow {
  const latest = firstMatch - 2 * DAY;
  const stored = time(bundle.config.registrationEndDate);
  const closesAt = Math.min(stored !== null && stored < firstMatch && firstMatch - stored < 60 * DAY ? stored : firstMatch - 10 * DAY, latest);
  // "Until midnight of the 16th" is the 15th for people.
  const closes = words(closesAt, bundle.timeZone).time === '00:00' ? closesAt - MINUTE : closesAt;
  const opens = Math.min(time(bundle.config.registrationStartDate) ?? closes - 14 * DAY, closes - 5 * DAY);
  return { opens, closes, draw: Math.min(closes + DAY, firstMatch - 12 * HOUR) };
}

/** How many of the teams have signed up at a moment of the registration: evenly over its days, in their real order. */
export function signedUpCount(window: RegistrationWindow, total: number, at: number): number {
  if (at >= window.closes) return total;
  return Math.max(0, Math.ceil(total * Math.min(1, (at - window.opens) / (window.closes - window.opens))));
}

const firstStage = (world: World) => {
  const id = [...world.stages].sort((a, b) => a.position - b.position)[0].id;
  return world.matches.filter((m) => m.stageId === id && !m.bye && m.at !== null);
};
const real = (list: WorldMatch[]) => list.filter((m) => !m.invented && m.games.length > 0);
const anyLive = (world: World, at: number) => world.matches.some((m) => !m.bye && m.start <= at && m.end > at);

/** About the middle of the first stage, between matches. */
function seasonMoment(world: World): number {
  const list = real(firstStage(world)).sort((a, b) => a.end - b.end);
  let at = list[Math.floor(list.length / 2) - 1].end + 30 * MINUTE;
  for (let i = 0; i < 48 && anyLive(world, at); i++) at += 30 * MINUTE;
  return at;
}

/** The busiest evening of the later half of the first stage, in the second game of one of its matches. */
function matchdayMoment(world: World): number {
  const list = real(firstStage(world)).sort((a, b) => a.start - b.start);
  const days = new Map<string, WorldMatch[]>();
  for (const m of list.slice(Math.floor(list.length / 2))) { const k = dayKey(m.start, world.timeZone); days.set(k, [...(days.get(k) ?? []), m]); }
  const all = firstStage(world);
  const size = (k: string) => all.filter((m) => dayKey(m.at!, world.timeZone) === k).length;
  // More than one match that evening, and the later evening among equals.
  const best = [...days.keys()].filter((k) => days.get(k)!.some((m) => m.games.length >= 2)).sort((a, b) => size(b) - size(a) || (a < b ? 1 : -1))[0];
  const evening = days.get(best)!.filter((m) => m.games.length >= 2);
  const live = evening[Math.floor((evening.length - 1) / 2)];
  const game = live.games[1];
  return Math.round(game.start + 0.6 * (game.end - game.start));
}

/** Between the two matches that decide who plays the final, half an hour before the second. */
function playoffMoment(world: World): number {
  const bracket = world.matches.filter((m) => m.stageKind === 'bracket' && !m.bye).sort((a, b) => a.start - b.start);
  const final = bracket.at(-1)!;
  const into = bracket.filter((m) => m.nextWinner?.matchId === final.id);
  const second = into.sort((a, b) => a.start - b.start).at(-1) ?? final;
  return Math.max(second.start - 30 * MINUTE, Math.min((into[0]?.end ?? 0) + 5 * MINUTE, second.start - 2 * MINUTE));
}

export function momentOf(world: World, state: StateKey): number {
  switch (state) {
    case 'registration': return world.registration.closes - 3 * DAY - 4.5 * HOUR;
    case 'season': return seasonMoment(world);
    case 'matchday': return matchdayMoment(world);
    case 'playoffs': return playoffMoment(world);
    case 'finished': return Math.max(...world.matches.map((m) => m.end)) + 20 * HOUR;
  }
}
