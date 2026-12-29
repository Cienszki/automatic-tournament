import { describe, expect, it } from 'vitest';
import { parsePrizeRule, placeOfCategory } from './prize-rule';

describe('the rule of a prize', () => {
  it('accepts the four rules', () => {
    for (const rule of [
      { kind: 'place', from: 1, to: 1 }, { kind: 'place', from: 3, to: 4 },
      { kind: 'statistic', metric: 'kills', by: 'game' }, { kind: 'statistic', metric: 'score', by: 'average', role: 'support' },
      { kind: 'final-mvp' }, { kind: 'hand', how: 'Losowanie na streamie po finale' },
    ]) expect(parsePrizeRule(rule)).toEqual(rule);
  });

  it('refuses what no rule means', () => {
    for (const bad of [
      null, 'place', {}, { kind: 'place', from: 0, to: 1 }, { kind: 'place', from: 4, to: 3 }, { kind: 'place', from: 1 },
      { kind: 'statistic', metric: 'charm', by: 'game' }, { kind: 'statistic', metric: 'kills', by: 'total' }, { kind: 'statistic', metric: 'kills', by: 'game', role: 'jungler' },
      { kind: 'final-mvp', extra: 1 }, { kind: 'hand', how: ' ' }, { kind: 'lottery' },
    ]) expect(parsePrizeRule(bad)).toBeNull();
  });
});

describe('a category of the old platform', () => {
  it('names a place in the ways organizers wrote it', () => {
    expect(placeOfCategory('1. Miejsce')).toEqual({ kind: 'place', from: 1, to: 1 });
    expect(placeOfCategory(' 2 miejsce ')).toEqual({ kind: 'place', from: 2, to: 2 });
    expect(placeOfCategory('Miejsca 3–4')).toEqual({ kind: 'place', from: 3, to: 4 });
    expect(placeOfCategory('5-8 miejsce')).toEqual({ kind: 'place', from: 5, to: 8 });
  });

  it('names none in any other words', () => {
    for (const text of ['MVP', '', '1. nagroda dla widza', 'Najlepszy mid', '4-3 miejsce', '0. miejsce']) expect(placeOfCategory(text)).toBeNull();
  });
});
