import { describe, expect, it } from 'vitest';
import type { Card, LeagueRound } from './schedule';
import { calendarStart, firstFrom, firstUnfinished, inProgress, openMatchday, opensWithBoldText, startOfDay, winnerSide } from './select';

const card = (at: string | null, status: Card['status'] = 'completed', scoreA = 2, scoreB = 0): Card => ({
  id: `${at}-${status}`, a: 'a', b: 'b', status, scoreA, scoreB, bestOf: 2, at: at ? Date.parse(at) : null, date: null, time: null,
});

describe('winnerSide', () => {
  it('names the side with more games of a finished match', () => {
    expect(winnerSide(card(null, 'completed', 2, 1))).toBe('a');
    expect(winnerSide(card(null, 'completed', 0, 2))).toBe('b');
    expect(winnerSide(card(null, 'completed', 1, 1))).toBeNull();
    expect(winnerSide(card(null, 'live', 1, 0))).toBeNull();
  });
});

describe('which set is open', () => {
  const sets = [[card('2026-11-01T18:00:00Z')], [card('2026-11-08T18:00:00Z', 'scheduled')], [card('2026-11-15T18:00:00Z', 'scheduled')]];

  it('without a clock: the first with something left to play, else the last', () => {
    expect(firstUnfinished(sets)).toBe(1);
    expect(firstUnfinished([[card('2026-11-01T18:00:00Z')], [card('2026-11-08T18:00:00Z')]])).toBe(1);
    expect(firstUnfinished([])).toBe(0);
  });

  it('in a league or a calendar, without a clock: the set being played, not the one a match was postponed in', () => {
    const done = (day: number) => card(`2026-11-0${day}T18:00:00Z`);
    const open = (day: number) => card(`2026-11-0${day}T18:00:00Z`, 'scheduled');
    expect(inProgress([[done(1)], [done(2)], [done(3), open(3)], [done(4)], [done(5), open(5)], [open(6)]])).toBe(4);
    expect(inProgress([[done(1), open(1)], [done(2)], [open(3)]])).toBe(2);
    expect(inProgress([[done(1), open(1)], [card('2026-11-02T18:00:00Z', 'live')], [open(3)]])).toBe(1);
    expect(inProgress([[done(1)], [done(2)], []])).toBe(2);
    // One match of a later set played early (on day 2), the current set played since (day 3).
    expect(inProgress([[done(1)], [done(3), open(4)], [done(2), open(5)]])).toBe(1);
    expect(inProgress([[done(1), open(1)], [done(2)]])).toBe(1);
    expect(inProgress([[open(1)], [open(2)]])).toBe(0);
    expect(inProgress([])).toBe(0);
  });

  it('with a clock: the first with a match at or after the moment, else the last', () => {
    expect(firstFrom(sets, Date.parse('2026-11-01T18:00:00Z'))).toBe(0);
    expect(firstFrom(sets, Date.parse('2026-11-09T00:00:00Z'))).toBe(2);
    expect(firstFrom(sets, Date.parse('2027-01-01T00:00:00Z'))).toBe(2);
    expect(firstFrom([[card(null, 'scheduled')], [card(null, 'scheduled')]], 0)).toBe(1);
  });

  it('opens a league on the round and the matchday in it', () => {
    const day = (number: number, at: string) => ({ number, columns: [{ id: 'g', name: 'G', tier: 1, color: null, cards: [card(at, 'scheduled')] }] });
    const rounds: LeagueRound[] = [
      { number: 1, matchdays: [day(1, '2026-11-01T18:00:00Z'), day(2, '2026-11-08T18:00:00Z')] },
      { number: 2, matchdays: [day(1, '2026-11-15T18:00:00Z'), day(2, '2026-11-22T18:00:00Z')] },
    ];
    const on = (moment: string) => openMatchday(rounds, (s) => firstFrom(s, Date.parse(moment)));
    expect(on('2026-11-02T00:00:00Z')).toEqual({ round: 0, day: 1 });
    expect(on('2026-11-16T00:00:00Z')).toEqual({ round: 1, day: 1 });
    expect(on('2027-01-01T00:00:00Z')).toEqual({ round: 1, day: 1 });
    expect(openMatchday([], inProgress)).toEqual({ round: 0, day: 0 });
  });
});

describe('startOfDay', () => {
  it('is midnight of the visitor’s own day', () => {
    const d = new Date(startOfDay(new Date(2026, 10, 5, 17, 30).getTime()));
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([5, 0, 0]);
  });
});

describe('calendarStart', () => {
  it('puts the open column in the middle, as far as the ends allow', () => {
    expect(calendarStart(5, 3, 10)).toBe(4);
    expect(calendarStart(0, 3, 10)).toBe(0);
    expect(calendarStart(9, 3, 10)).toBe(7);
    expect(calendarStart(1, 3, 2)).toBe(0);
    expect(calendarStart(4, 1, 10)).toBe(4);
  });
});

describe('opensWithBoldText', () => {
  const done = card('2026-11-01T18:00:00Z', 'completed');
  const toCome = card('2026-12-01T18:00:00Z', 'scheduled');

  it('looks at the matches the schedule opens on', () => {
    expect(opensWithBoldText({ format: 'swiss', rounds: [{ number: 1, cards: [done], byeTeams: [] }, { number: 2, cards: [done, toCome], byeTeams: [] }] })).toBe(true);
    expect(opensWithBoldText({ format: 'swiss', rounds: [{ number: 1, cards: [{ ...done, playoff: 'GF' }], byeTeams: [] }, { number: 2, cards: [done], byeTeams: [] }] })).toBe(false);
    expect(opensWithBoldText({ format: 'mmr-limited', columns: [{ label: 'a', cards: [done] }, { label: 'b', cards: [{ ...done, playoff: 'GF' }] }] })).toBe(true);
    const columns = [{ id: 'g', name: 'G', tier: 1, color: null, cards: [toCome] }];
    expect(opensWithBoldText({ format: 'league', rounds: [{ number: 1, matchdays: [{ number: 1, columns }] }] })).toBe(true);
    expect(opensWithBoldText({ format: 'league', rounds: [] })).toBe(false);
    // A match postponed in the first matchday is not on the first screen; the second is.
    const day = (number: number, ...cards: Card[]) => ({ number, columns: [{ id: 'g', name: 'G', tier: 1, color: null, cards }] });
    expect(opensWithBoldText({ format: 'league', rounds: [{ number: 1, matchdays: [day(1, toCome), day(2, done)] }] })).toBe(false);
  });
});
