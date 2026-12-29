import { describe, expect, it } from 'vitest';
import { bracketShape, type BracketShape, type ShapeMatch } from './shape';

type Side = 'upper' | 'lower' | 'wildcard' | 'final' | 'third_place';
const m = (id: string, side: Side, round: number, position: number, nextWinner: string | null): ShapeMatch => ({ id, side, round, position, nextWinner });
const at = (shape: BracketShape, id: string) => shape.placed.find((p) => p.id === id)!;

/** A single bracket of `teams` (a power of two), as the generator stores it. */
const single = (teams: number): ShapeMatch[] => {
  const out: ShapeMatch[] = [];
  for (let n = teams / 2, r = 1; n >= 1; n /= 2, r++) for (let p = 1; p <= n; p++) out.push(m(`r${r}p${p}`, n === 1 ? 'final' : 'upper', r, p, n === 1 ? null : `r${r + 1}p${Math.ceil(p / 2)}`));
  return out;
};

const DOUBLE = [
  m('wc', 'wildcard', 1, 1, 'l1a'), m('u1a', 'upper', 1, 1, 'u2'), m('u1b', 'upper', 1, 2, 'u2'), m('u2', 'upper', 2, 1, 'gf'),
  m('l1a', 'lower', 1, 1, 'l2'), m('l1b', 'lower', 1, 2, 'l2'), m('l2', 'lower', 2, 1, 'l3'), m('l3', 'lower', 3, 1, 'gf'), m('gf', 'final', 1, 1, null),
];

describe('the shape of a bracket', () => {
  it('draws four teams as semifinals and a final, the final level between them', () => {
    const s = bracketShape([m('sf1', 'upper', 1, 1, 'gf'), m('sf2', 'upper', 1, 2, 'gf'), m('gf', 'final', 2, 1, null)]);
    expect([s.cols, s.upper, s.lower, s.bands]).toEqual([2, 2, 0, false]);
    expect(['sf1', 'sf2', 'gf'].map((id) => [at(s, id).col, at(s, id).y])).toEqual([[0, 0.5], [0, 1.5], [1, 1]]);
    expect(s.headings.map((h) => [h.col, h.matchId])).toEqual([[0, 'sf1'], [1, 'gf']]);
    expect(s.links).toEqual([{ from: 'sf1', to: 'gf' }, { from: 'sf2', to: 'gf' }]);
  });

  it.each([8, 16, 32])('stands every later round of %i teams level with the two matches before it', (teams) => {
    const s = bracketShape(single(teams));
    expect([s.cols, s.upper]).toEqual([Math.log2(teams), teams / 2]);
    for (const p of s.placed.filter((x) => x.col > 0)) {
      const from = s.links.filter((l) => l.to === p.id).map((l) => at(s, l.from));
      expect(from.map((x) => x.col)).toEqual([p.col - 1, p.col - 1]);
      expect(p.y).toBe((from[0].y + from[1].y) / 2);
    }
    // Every match has its own place.
    expect(new Set(s.placed.map((p) => `${p.col} ${p.y}`)).size).toBe(teams - 1);
  });

  it('puts the third place into the final’s column', () => {
    const s = bracketShape([...single(8), m('t', 'third_place', 3, 1, null)]);
    expect(at(s, 't')).toEqual({ ...at(s, 'r3p1'), id: 't', section: 'third' });
    expect(s.headings.map((h) => h.matchId)).toEqual(['r1p1', 'r2p1', 'r3p1']);
  });

  it('draws a double bracket in two bands, the upper rounds spread over the lower ones, a wild card first', () => {
    const s = bracketShape(DOUBLE);
    expect([s.bands, s.upper, s.lower, s.cols]).toEqual([true, 2, 2, 5]);
    expect(['wc', 'u1a', 'u2', 'l1a', 'l2', 'l3', 'gf'].map((id) => at(s, id).col)).toEqual([0, 1, 3, 1, 2, 3, 4]);
    // The wild card stands level with the lower match it feeds; the grand final between the two finals.
    expect([at(s, 'wc').y, at(s, 'wc').drop]).toEqual([at(s, 'l1a').y, 1]);
    expect([at(s, 'gf').y, at(s, 'gf').drop]).toEqual([(at(s, 'u2').y + at(s, 'l3').y) / 2, 0.5]);
    expect(s.headings.map((h) => [h.band, h.col, h.matchId])).toEqual([
      ['upper', 1, 'u1a'], ['upper', 3, 'u2'], ['lower', 1, 'l1a'], ['lower', 2, 'l2'], ['lower', 3, 'l3'], ['lower', 0, 'wc'], ['upper', 4, 'gf'],
    ]);
  });

  it('keeps two wild cards of one match apart, and a bracket of one match in one column', () => {
    const s = bracketShape([...DOUBLE, m('wc2', 'wildcard', 1, 2, 'l1a')]);
    expect(at(s, 'wc2').y).toBe(at(s, 'wc').y + 1);
    expect(bracketShape([m('gf', 'final', 1, 1, null)])).toMatchObject({ cols: 1, upper: 0, placed: [{ id: 'gf', col: 0, y: 0.5 }] });
    expect(bracketShape([])).toMatchObject({ cols: 0, placed: [], headings: [], links: [] });
  });
});
