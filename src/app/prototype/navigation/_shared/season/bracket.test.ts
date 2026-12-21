import { describe, expect, it } from 'vitest';
import { bracketShape } from './bracket';

type Side = 'upper' | 'lower' | 'wildcard' | 'final' | 'third_place';
const m = (id: string, side: Side, round: number, position: number, next: string | null) => ({ id, side, round, position, nextWinner: next ? { matchId: next, slot: 'a' as const } : null });
const at = (shape: ReturnType<typeof bracketShape>, id: string) => shape.placed.find((p) => p.id === id)!;

describe('the shape of a bracket', () => {
  it('draws four teams as semifinals and a final, the final level between them', () => {
    const s = bracketShape([m('sf1', 'upper', 1, 1, 'gf'), m('sf2', 'upper', 1, 2, 'gf'), m('gf', 'final', 2, 1, null)]);
    expect(s.cols).toBe(2);
    expect([at(s, 'sf1').col, at(s, 'sf2').col, at(s, 'gf').col]).toEqual([0, 0, 1]);
    expect([at(s, 'sf1').y, at(s, 'sf2').y, at(s, 'gf').y]).toEqual([0.5, 1.5, 1]);
    expect(s.headings.map((h) => h.text)).toEqual(['Półfinały', 'Finał']);
    expect(s.bands).toBe(false);
    expect(s.links).toEqual([{ from: 'sf1', to: 'gf' }, { from: 'sf2', to: 'gf' }]);
  });

  it('names a single bracket’s rounds by their size, and puts the third place under the final', () => {
    const s = bracketShape([
      m('q1', 'upper', 1, 1, 's1'), m('q2', 'upper', 1, 2, 's1'), m('q3', 'upper', 1, 3, 's2'), m('q4', 'upper', 1, 4, 's2'),
      m('s1', 'upper', 2, 1, 'f'), m('s2', 'upper', 2, 2, 'f'), m('f', 'final', 3, 1, null), m('t', 'third_place', 3, 1, null),
    ]);
    expect(s.headings.map((h) => h.text)).toEqual(['Ćwierćfinały', 'Półfinały', 'Finał']);
    expect(at(s, 's1').y).toBe(1);
    expect(at(s, 'f').y).toBe(2);
    expect(at(s, 't').col).toBe(at(s, 'f').col);
    expect(at(s, 't').y).toBeGreaterThan(at(s, 'f').y);
  });

  it('draws a double bracket in two bands, the upper rounds spread over the lower ones, a wild card first', () => {
    const s = bracketShape([
      m('wc', 'wildcard', 1, 1, 'l1a'),
      m('u1a', 'upper', 1, 1, 'u2'), m('u1b', 'upper', 1, 2, 'u2'), m('u2', 'upper', 2, 1, 'gf'),
      m('l1a', 'lower', 1, 1, 'l2'), m('l1b', 'lower', 1, 2, 'l2'), m('l2', 'lower', 2, 1, 'l3'), m('l3', 'lower', 3, 1, 'gf'),
      m('gf', 'final', 1, 1, null),
    ]);
    expect(s.bands).toBe(true);
    expect([s.upper, s.lower]).toEqual([2, 2]);
    expect(at(s, 'wc').col).toBe(0);
    expect([at(s, 'u1a').col, at(s, 'u2').col]).toEqual([1, 3]);
    expect([at(s, 'l1a').col, at(s, 'l2').col, at(s, 'l3').col, at(s, 'gf').col]).toEqual([1, 2, 3, 4]);
    // The wild card stands level with the lower match it feeds; the grand final between the two finals.
    expect(at(s, 'wc').y).toBe(at(s, 'l1a').y);
    expect(at(s, 'gf').y).toBe((at(s, 'u2').y + at(s, 'l3').y) / 2);
    expect(s.headings.filter((h) => h.band === 'upper').map((h) => h.text)).toEqual(['Runda 1', 'Finał górnej', 'Wielki finał']);
    expect(s.headings.filter((h) => h.band === 'lower').map((h) => h.text)).toEqual(['Runda 1', 'Runda 2', 'Finał dolnej', 'Dzika karta']);
  });
});
