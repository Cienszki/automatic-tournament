import { describe, expect, it } from 'vitest';
import { roundName, roundOf } from './rounds';
import type { Season, SeasonMatch } from './season';

type M = Pick<SeasonMatch, 'id' | 'side' | 'round' | 'nextWinner'>;
const m = (id: string, round: number, next: string | null, side: string | null = 'upper'): M => ({ id, side, round, nextWinner: next ? { matchId: next, slot: 'a' } : null });
const seasonOf = (bracket: M[]) => ({ bracket }) as unknown as Season;

describe('the names of bracket rounds', () => {
  // Eight teams, one bracket, a match for third place.
  const single = [m('q1', 1, 's1'), m('q2', 1, 's1'), m('q3', 1, 's2'), m('q4', 1, 's2'), m('s1', 2, 'f'), m('s2', 2, 'f'), m('f', 3, null), m('t', 3, null, 'third_place')];
  const s = seasonOf(single);
  it('names a single bracket in plain Polish', () => {
    expect(single.map((x) => roundName(x, s))).toEqual(['Ćwierćfinał', 'Ćwierćfinał', 'Ćwierćfinał', 'Ćwierćfinał', 'Półfinał', 'Półfinał', 'Finał', 'Mecz o 3. miejsce']);
    expect(roundOf(single[4], s)).toBe('półfinału');
    expect(roundOf(single[0], s)).toBe('ćwierćfinału');
  });
  it('keeps the grand final and the two sides of a double bracket', () => {
    const double = [m('u1', 1, 'u2'), m('l1', 1, 'l2', 'lower'), m('l2', 2, 'gf', 'lower'), m('u2', 2, 'gf'), m('gf', 3, null, 'final')];
    const d = seasonOf(double);
    expect(double.map((x) => roundName(x, d))).toEqual(['Górna drabinka, runda 1', 'Dolna drabinka, runda 1', 'Finał dolnej drabinki', 'Finał górnej drabinki', 'Wielki finał']);
    expect(roundOf(double[1], d)).toBe('rundy 1 dolnej drabinki');
    expect(roundOf(double[2], d)).toBe('finału dolnej drabinki');
  });
  it('numbers the early rounds of a larger bracket', () => {
    const big = [m('r1', 1, 'q1'), ...single];
    expect(roundName(big[0], seasonOf(big))).toBe('Runda 1');
  });
});
