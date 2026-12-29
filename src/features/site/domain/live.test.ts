// When a page asks what is live, and which answers mean that the page is out of date.
import { describe, expect, it } from 'vitest';
import { ASK_AFTER, ASK_BEFORE, askIn, liveKey, soonOf, timeLeft, type ComingMatch, type LiveMatch } from './live';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 10, 5, 18);
const match = (scores: [number, number] = [0, 0]): LiveMatch => ({
  id: 'a-vs-b', teams: [{ name: 'A', tag: null, logoUrl: null, score: scores[0] }, { name: 'B', tag: null, logoUrl: null, score: scores[1] }], game: scores[0] + scores[1] + 1, bestOf: 3, stream: null,
});

describe('asking what is live', () => {
  it('asks at once while a match is played, whatever comes next', () => {
    expect(askIn({ matches: [match()], next: null }, NOW)).toBe(0);
    expect(askIn({ matches: [match()], next: NOW + 48 * HOUR }, NOW)).toBe(0);
  });

  it('asks from a quarter before the next match until three hours after its start', () => {
    const next = NOW + HOUR;
    expect(askIn({ matches: [], next }, NOW)).toBe(HOUR - ASK_BEFORE);
    expect(askIn({ matches: [], next }, next - ASK_BEFORE)).toBe(0);
    expect(askIn({ matches: [], next }, next + ASK_AFTER)).toBe(0);
    expect(askIn({ matches: [], next }, next + ASK_AFTER + 1)).toBeNull();
  });

  it('asks nothing when the next match is days away or has no time', () => {
    expect(askIn({ matches: [], next: NOW + 48 * HOUR }, NOW)).toBeNull();
    expect(askIn({ matches: [], next: null }, NOW)).toBeNull();
  });

  it('tells states apart by the matches, their scores and the next start', () => {
    const one = liveKey({ matches: [match([1, 0])], next: null });
    expect(liveKey({ matches: [match([1, 0])], next: null })).toBe(one);
    for (const other of [{ matches: [match([1, 1])], next: null }, { matches: [], next: null }, { matches: [match([1, 0])], next: NOW }]) expect(liveKey(other)).not.toBe(one);
  });
});

describe('what is next while nothing is live', () => {
  const coming = (id: string, at: number, a: string, b: string | null): ComingMatch => ({
    id, at, when: '', whenLong: '', teams: [{ id: a, name: a, tag: null, logoUrl: null }, b === null ? null : { id: b, name: b, tag: null, logoUrl: null }],
  });
  const first = coming('first', NOW + HOUR, 'a', 'b');
  const later = coming('later', NOW + 30 * HOUR, 'c', null);
  const matches = [first, later];

  it('is the next match, or the own one of a member of a team that has one', () => {
    expect(soonOf({ closes: null, matches }, null, NOW)).toEqual({ kind: 'next', match: first, mine: false });
    expect(soonOf({ closes: null, matches }, 'c', NOW)).toEqual({ kind: 'next', match: later, mine: true });
    expect(soonOf({ closes: null, matches }, 'out', NOW)).toEqual({ kind: 'next', match: first, mine: false });
    expect(soonOf({ closes: null, matches: [] }, null, NOW)).toBeNull();
  });

  it('is no longer a match nobody started, once the live endpoint has given up on it', () => {
    expect(soonOf({ closes: null, matches }, null, first.at + ASK_AFTER)).toMatchObject({ match: first });
    expect(soonOf({ closes: null, matches }, null, first.at + ASK_AFTER + 1)).toBeNull();
  });

  it('is the end of the sign-ups until it has passed', () => {
    expect(soonOf({ closes: NOW + 1, matches: [] }, null, NOW)).toEqual({ kind: 'signups', closes: NOW + 1 });
    expect(soonOf({ closes: NOW, matches: [] }, null, NOW)).toBeNull();
  });

  it('counts the time left as the pages beside the bar do', () => {
    const left = [84, 81, 49, 36, 35.9, 24, 0.2].map((h) => timeLeft(NOW + h * HOUR, NOW));
    expect(left).toEqual([
      { unit: 'days', n: 4 }, { unit: 'days', n: 3 }, { unit: 'days', n: 2 }, { unit: 'days', n: 2 }, { unit: 'hours', n: 36 }, { unit: 'hours', n: 24 }, { unit: 'hours', n: 1 },
    ]);
  });
});
