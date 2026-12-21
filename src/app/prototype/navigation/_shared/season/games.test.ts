import { describe, expect, it } from 'vitest';
import { applyCast, mainCaster, seedCasters, withMain, type Caster } from './casting';
import { bucketsFor, fillBuckets, lineupPoints, scorePicks } from './games';

describe('pick\'em baskets', () => {
  it('drops teams as single elimination does, with the live points', () => {
    expect(bucketsFor(16).map((b) => [b.from, b.to, b.points])).toEqual([[1, 1, 16], [2, 2, 15], [3, 4, 13], [5, 8, 9], [9, 16, 1]]);
    expect(bucketsFor(6).map((b) => [b.from, b.to])).toEqual([[1, 1], [2, 2], [3, 4], [5, 6]]);
  });

  it('fills the baskets in order from a ranking', () => {
    expect(fillBuckets(['a', 'b', 'c', 'd', 'e'], bucketsFor(4))).toEqual({ p1: ['a'], p2: ['b'], 'p3-4': ['c', 'd'] });
  });

  it('scores a hit, a miss and a team still playing', () => {
    const buckets = bucketsFor(4);
    const known = new Map<string, [number, number]>([['a', [1, 1]], ['b', [3, 4]]]);
    const s = scorePicks({ p1: ['a'], p2: ['b'], 'p3-4': ['c', 'd'] }, buckets, known, false);
    expect(s.state.get('a')).toBe('hit');
    expect(s.state.get('b')).toBe('miss');
    expect(s.state.get('c')).toBe('pending');
    expect(s.points).toBe(4);
    expect(s.possible).toBe(4 + 1 + 1);
  });

  it('counts a shared place as a hit once the tournament is over', () => {
    const buckets = bucketsFor(4);
    const known = new Map<string, [number, number]>([['b', [3, 4]]]);
    expect(scorePicks({ p2: [], 'p3-4': ['b'], p1: [] }, buckets, known, true).state.get('b')).toBe('hit');
  });
});

describe('fantasy points', () => {
  it('adds the scores of the line-up\'s players', () => {
    expect(lineupPoints({ Carry: 'x', Mid: 'y', Offlane: 'z' }, new Map([['x', 10], ['y', 5.5]]))).toBe(15.5);
  });
});

describe('casting', () => {
  const me = { id: 'me', name: 'Me', avatar: null, stream: null };
  const other = { id: 'o', name: 'Other', avatar: null, stream: 'twitch.tv/o' };
  it('takes the lead of a free match and joins a taken one as co-caster', () => {
    expect(mainCaster(applyCast([], me, 'take'))?.id).toBe('me');
    const joined = applyCast([{ ...other, main: true }], me, 'take');
    expect(joined.map((c) => [c.id, c.main])).toEqual([['o', true], ['me', false]]);
  });

  it('hands the lead to the earliest co-caster when the lead drops', () => {
    const list: Caster[] = [{ ...me, main: true }, { ...other, main: false }];
    expect(mainCaster(applyCast(list, me, 'drop'))?.id).toBe('o');
  });

  it('lets only the lead hand the lead over', () => {
    const list: Caster[] = [{ ...other, main: true }, { ...me, main: false }];
    expect(applyCast(list, me, { main: 'me' })).toEqual(list);
    expect(mainCaster(applyCast(withMain([{ ...me, main: true }, { ...other, main: false }]), me, { main: 'o' }))?.id).toBe('o');
  });

  it('gives a match the same casters every time', () => {
    expect(seedCasters('m1', me, [other])).toEqual(seedCasters('m1', me, [other]));
  });
});
