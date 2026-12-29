import { describe, expect, it } from 'vitest';
import { playedAt } from './played-at';
import { buildSteps } from './steps';
import { day, matchRow, played, season } from './testing';

const at = (scheduledAt: string | null, firstGameAt: string | null) => playedAt({ scheduledAt, firstGameAt }, 'Europe/Warsaw');

describe('when a finished match was played', () => {
  it('is its planned time on the planned day, however late the lobby started', () => {
    expect(at('2026-06-22T16:00:00.000Z', '2026-06-22T19:40:00.000Z')).toBe('2026-06-22T16:00:00.000Z');
  });

  it('is the start of its first game when that was on another day in the tournament’s zone', () => {
    expect(at('2026-06-24T17:00:00.000Z', '2026-06-23T16:31:00.000Z')).toBe('2026-06-23T16:31:00.000Z');
    // 00:10 in Warsaw is the next day, though the same one in UTC.
    expect(at('2026-06-22T21:30:00.000Z', '2026-06-22T22:10:00.000Z')).toBe('2026-06-22T22:10:00.000Z');
  });

  it('is the planned time of a walkover, and the first game’s of a match nobody set', () => {
    expect(at('2026-06-24T17:00:00.000Z', null)).toBe('2026-06-24T17:00:00.000Z');
    expect(at(null, '2026-06-23T16:31:00.000Z')).toBe('2026-06-23T16:31:00.000Z');
    expect(at(null, null)).toBeNull();
  });
});

describe('Terminarz', () => {
  it('lists a finished match on the day it was played, one to come on the day it is set for', () => {
    const steps = buildSteps(season('mmr-limited', [
      matchRow({ id: 'moved', scheduledAt: day(2), firstGameAt: day(1), ...played() }), matchRow({ id: 'given', scheduledAt: day(2), forfeitTeamId: 'b', ...played() }), matchRow({ id: 'next', scheduledAt: day(3) }),
    ]));
    expect(steps[0].days!.map((d) => [d.key, d.matches.map((m) => m.id)])).toEqual([['2026-06-23', ['moved']], ['2026-06-24', ['given']], ['2026-06-25', ['next']]]);
  });
});
