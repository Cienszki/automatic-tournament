// When a page asks what is live, and which answers mean that the page is out of date.
import { describe, expect, it } from 'vitest';
import { ASK_AFTER, ASK_BEFORE, askIn, liveKey, type LiveMatch } from './live';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 10, 5, 18);
const match = (scores: [number, number] = [0, 0]): LiveMatch => ({
  id: 'a-vs-b', teams: [{ name: 'A', logoUrl: null, score: scores[0] }, { name: 'B', logoUrl: null, score: scores[1] }], game: scores[0] + scores[1] + 1, bestOf: 3, stream: null,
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
