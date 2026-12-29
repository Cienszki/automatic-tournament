// When a finished match was played. Teams often agree on another day without anyone moving the
// match, so its stored time can be a day it was not played on: the day is that of its first game.
// On the planned day the planned time stands (a lobby always starts some minutes late). A match
// without games, a walkover, keeps the day it was set for. Used by every page that dates a finished
// match, so that they agree. Pure.

import { dayKey } from '@/platform/format';

export interface PlayedMatch {
  /** Its planned time, ISO; null when nobody set one. */
  scheduledAt: string | null;
  /** When its first game started, ISO; null without games. */
  firstGameAt: string | null;
}

/** ISO; null for a match without a time and without games. */
export function playedAt({ scheduledAt, firstGameAt }: PlayedMatch, timeZone: string): string | null {
  if (!firstGameAt || !scheduledAt) return firstGameAt ?? scheduledAt;
  return dayKey(Date.parse(firstGameAt), timeZone) === dayKey(Date.parse(scheduledAt), timeZone) ? scheduledAt : firstGameAt;
}
