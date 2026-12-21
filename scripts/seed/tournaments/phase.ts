// How far a seed tournament has got. Each format supports the phases that mean something for it.
//
//   registration  sign-ups open, some teams pending, nothing drawn
//   draw          sign-ups closed, every team in, groups and pairings not drawn yet
//   mid-season    some rounds played, the next one ahead
//   matchday      as mid-season, with the next round being played today: some of its matches
//                 over, one in progress (a game won, the next under way), the rest later today
//   playoffs      the group stage over, the bracket under way (formats with a bracket)
//   finished      everything played

import type { TournamentRow } from '../builders';

export const PHASES = ['registration', 'draw', 'mid-season', 'matchday', 'playoffs', 'finished'] as const;
export type Phase = (typeof PHASES)[number];

export function isPhase(value: string): value is Phase {
  return (PHASES as readonly string[]).includes(value);
}

export function statusFor(phase: Phase): TournamentRow['status'] {
  return phase === 'registration' ? 'registration' : phase === 'finished' ? 'completed' : 'active';
}

/** Phases before the draw: no group has its teams, no match exists. */
export const beforeDraw = (phase: Phase): boolean => phase === 'registration' || phase === 'draw';

const WEEK = 7 * 24 * 3_600_000;

/**
 * When round 1 was (or will be) played, so that `played` weekly rounds are in the past and the
 * next one is about half a week ahead of `now`. Times are at 19:00 UTC.
 */
export function firstRoundFor(now: Date, played: number): Date {
  const first = new Date(now.getTime() - (played - 0.5) * WEEK);
  first.setUTCHours(19, 0, 0, 0);
  return first;
}
