import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../../../messages/en.json';
import pl from '../../../../../messages/pl.json';
import { comesFrom, roundName, type RoundTranslator } from './round-words';
import type { BracketRound, RoundKind } from './rounds';

const words = (locale: 'pl' | 'en') => createTranslator({ locale, messages: locale === 'pl' ? pl : en, namespace: 'rounds' }) as unknown as RoundTranslator;
const round = (kind: RoundKind, n = 1, name: string | null = null): BracketRound => ({ kind, n, key: kind, name });
const KINDS: RoundKind[] = ['grandFinal', 'final', 'third', 'semifinal', 'quarterfinal', 'eighthfinal', 'upperFinal', 'lowerFinal', 'round', 'upper', 'lower', 'wildcard'];

describe('a bracket round in words', () => {
  it('has a name and a declined form for every kind, in both languages', () => {
    for (const locale of ['pl', 'en'] as const) for (const kind of KINDS) {
      expect(roundName(words(locale), round(kind, 2))).not.toMatch(/rounds\./);
      expect(comesFrom(words(locale), round(kind, 2), 'winner')).not.toMatch(/rounds\./);
    }
  });
  it('reads as a sentence', () => {
    expect(roundName(words('pl'), round('upper', 2))).toBe('Górna drabinka, runda 2');
    expect(comesFrom(words('pl'), round('semifinal'), 'winner')).toBe('Zwycięzca półfinału');
    expect(comesFrom(words('pl'), round('upper', 1), 'loser')).toBe('Przegrany rundy 1 górnej drabinki');
  });
  it('puts the organizer’s name first', () => {
    expect(roundName(words('pl'), round('semifinal', 1, 'Mały finał'))).toBe('Mały finał');
    expect(comesFrom(words('pl'), round('semifinal', 1, 'Mały finał'), 'winner')).toBe('Zwycięzca: Mały finał');
  });
});
