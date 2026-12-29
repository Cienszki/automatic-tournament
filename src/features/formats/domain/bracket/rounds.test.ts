import { describe, expect, it } from 'vitest';
import { bracketRounds, type RoundMatch } from './rounds';

const m = (id: string, round: number, next: string | null, side = 'upper'): RoundMatch => ({ id, side, round, nextWinnerMatchId: next });
const kinds = (list: RoundMatch[], names?: Record<string, string>) => {
  const rounds = bracketRounds(list, names);
  return list.map((x) => rounds.get(x.id)!.key);
};

/** Eight teams, one bracket, a match for third place. */
const EIGHT = [
  m('q1', 1, 's1'), m('q2', 1, 's1'), m('q3', 1, 's2'), m('q4', 1, 's2'), m('s1', 2, 'f'), m('s2', 2, 'f'), m('f', 3, null, 'final'), m('t', 3, null, 'third_place'),
];

describe('the rounds of a bracket', () => {
  it('names the last rounds of a single bracket', () => {
    expect(kinds(EIGHT)).toEqual(['quarterfinal', 'quarterfinal', 'quarterfinal', 'quarterfinal', 'semifinal', 'semifinal', 'final', 'third-place']);
    expect(bracketRounds(EIGHT).get('f')).toEqual({ kind: 'final', n: 3, key: 'final', name: null });
  });

  it('calls eight matches before the quarterfinals the round of 16, and numbers what is before', () => {
    const eight = Array.from({ length: 8 }, (_, i) => m(`e${i}`, 2, `q${(i >> 1) + 1}`));
    const big = [m('r1', 1, 'e0'), ...eight, ...EIGHT];
    expect(kinds(big).slice(0, 3)).toEqual(['round-1', 'round-of-16', 'round-of-16']);
  });

  it('numbers a round that leads to the quarterfinals without filling them', () => {
    expect(kinds([m('r1', 1, 'q1'), ...EIGHT])[0]).toBe('round-1');
  });

  it('tells the two sides of a double bracket apart, with a grand final', () => {
    const double = [m('w', 1, 'l1', 'wildcard'), m('u1', 1, 'u2'), m('l1', 1, 'l2', 'lower'), m('l2', 2, 'gf', 'lower'), m('u2', 2, 'gf'), m('gf', 1, null, 'final')];
    const rounds = bracketRounds(double);
    expect(double.map((x) => rounds.get(x.id)!.kind)).toEqual(['wildcard', 'upper', 'lower', 'lowerFinal', 'upperFinal', 'grandFinal']);
    expect(kinds(double)).toEqual(['wildcard', 'upper-round-1', 'lower-round-1', 'lower-final', 'upper-final', 'final']);
  });

  it('names a bracket of two rounds and one of a single match', () => {
    expect(kinds([m('a', 1, 'f'), m('b', 1, 'f'), m('f', 2, null)])).toEqual(['semifinal', 'semifinal', 'final']);
    expect(kinds([m('f', 1, null)])).toEqual(['final']);
  });

  it('numbers the rounds of a bracket whose links are missing', () => {
    expect(kinds([m('a', 1, null), m('b', 1, null), m('f', 2, null)])).toEqual(['round-1', 'round-1', 'final']);
  });

  it('puts the organizer\'s name for a round first', () => {
    const rounds = bracketRounds(EIGHT, { semifinal: 'Finał Czterech', final: '  ' });
    expect(rounds.get('s1')!.name).toBe('Finał Czterech');
    expect(rounds.get('f')!.name).toBeNull();
  });
});
