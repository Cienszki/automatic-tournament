// What the browser works out from the schedule's content: who won a match, and which round, matchday
// or column the schedule opens on. The page's HTML does not depend on the time (it is stored
// until its data changes), so it opens on the one being played, as the results tell; the browser then
// looks at the clock. Both end on the last one when everything is over. Pure.

import type { Card, LeagueRound, Matchday, ScheduleLayout } from './schedule';

/** The winner of a finished match; null for a draw or a match not finished. */
export function winnerSide(card: Pick<Card, 'status' | 'scoreA' | 'scoreB'>): 'a' | 'b' | null {
  if (card.status !== 'completed' || card.scoreA === card.scoreB) return null;
  return card.scoreA > card.scoreB ? 'a' : 'b';
}

export const cardsOfMatchday = (day: Matchday): Card[] => day.columns.flatMap((c) => c.cards);
export const cardsOfRound = (round: LeagueRound): Card[] => round.matchdays.flatMap(cardsOfMatchday);

function firstOrLast(sets: readonly (readonly Card[])[], isOpen: (card: Card) => boolean): number {
  const i = sets.findIndex((cards) => cards.some(isOpen));
  return i !== -1 ? i : Math.max(0, sets.length - 1);
}

/**
 * The first set with a match not finished yet; the last when there is none. For Swiss rounds, which
 * are paired only when the one before is over.
 */
export const firstUnfinished = (sets: readonly (readonly Card[])[]): number => firstOrLast(sets, (c) => c.status !== 'completed');

/** The set of the match played last (finished or live), by its date; among undated ones, by its place. */
function lastPlayed(sets: readonly (readonly Card[])[]): number {
  let set = 0;
  let latest = -Infinity;
  sets.forEach((cards, i) => {
    for (const c of cards) {
      const at = c.at ?? -Infinity;
      if (c.status !== 'scheduled' && at >= latest) [set, latest] = [i, at];
    }
  });
  return set;
}

/**
 * The set being played, without a clock: the first with something left to play, from the set of the
 * match played last on. A match postponed in an earlier set does not hold the schedule there, and
 * one played early in a later set only until the next match is played. Otherwise the set after it,
 * or the last.
 */
export function inProgress(sets: readonly (readonly Card[])[]): number {
  const played = lastPlayed(sets);
  const open = sets.findIndex((cards, i) => i >= played && cards.some((c) => c.status !== 'completed'));
  return open !== -1 ? open : Math.max(0, Math.min(played + 1, sets.length - 1));
}

/** The first set with a match at or after this moment; the last when there is none. */
export const firstFrom = (sets: readonly (readonly Card[])[], from: number): number => firstOrLast(sets, (c) => c.at !== null && c.at >= from);

/** The round and matchday a league opens on, by the given rule for picking one of several sets. */
export function openMatchday(rounds: readonly LeagueRound[], pick: (sets: Card[][]) => number): { round: number; day: number } {
  const round = pick(rounds.map(cardsOfRound));
  return { round, day: rounds[round] ? pick(rounds[round].matchdays.map(cardsOfMatchday)) : 0 };
}

/** The matches in front when the schedule opens (in the calendar, its middle column). */
function openingCards(layout: ScheduleLayout): Card[] {
  switch (layout.format) {
    case 'league': {
      const { round, day } = openMatchday(layout.rounds, inProgress);
      return layout.rounds[round]?.matchdays[day] ? cardsOfMatchday(layout.rounds[round].matchdays[day]) : [];
    }
    case 'swiss': return layout.rounds[firstUnfinished(layout.rounds.map((r) => r.cards))]?.cards ?? [];
    case 'mmr-limited': return layout.columns[inProgress(layout.columns.map((c) => c.cards))]?.cards ?? [];
  }
}

/** Whether the first screen has bold text: the series length of a match to come, a live or playoff badge. */
export const opensWithBoldText = (layout: ScheduleLayout): boolean =>
  openingCards(layout).some((c) => c.status !== 'completed' || c.playoff !== undefined);

/** Midnight before this moment, in the visitor's own zone. */
export function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The first visible column of the calendar so that column `center` stands in the middle, as far as the ends allow. */
export const calendarStart = (center: number, visibleColumns: number, total: number): number =>
  Math.max(0, Math.min(center - Math.floor(visibleColumns / 2), total - visibleColumns));
