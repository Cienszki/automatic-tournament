import { expect, it } from 'vitest';
import { lettersOf, shortName } from './letters';

it('shortens a name to its tag, else its initials', () => {
  expect(shortName('Uncreative Baboons', 'UB')).toBe('UB');
  expect(shortName('Uncreative Baboons', null)).toBe('UB');
  expect(shortName('Statek', null)).toBe('Stat');
});

it('stands for a missing logo in three letters at most', () => {
  expect(lettersOf(shortName('Statek', null))).toBe('STA');
  expect(lettersOf(shortName('Żółwie Ninja', 'żn'))).toBe('ŻN');
});
