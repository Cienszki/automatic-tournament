import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { testView } from '../domain/testing';
import { TeamName } from './schedule/TeamName';

const { theme } = testView('swiss', []);
const name = (text: string, plain = false) => {
  render(<TeamName theme={theme} locale="pl" text={text} plain={plain} />);
  return screen.getByText(text);
};

describe('a team’s name', () => {
  it('carries the whole name as a note when it is so long that a narrow row may cut it', () => {
    for (const text of ['Stowarzyszenie Przyjaciół Drzewa', 'Niezwyciężona Armia Wschodu', 'Konstantynopolitanka']) for (const plain of [false, true]) {
      expect(name(`${text} ${plain}`, plain)).toHaveAttribute('data-tip', `${text} ${plain}`);
    }
  });

  it('has no note when it is shorter: it shrinks and stays whole', () => {
    for (const text of ['SEX', 'Nafeedowalem', 'Meld z Zaskoczenia']) expect(name(text, true)).not.toHaveAttribute('data-tip');
  });
});
