// Brackets and seasons for the tables' tests.

import type { ShapeMatch } from '@/features/formats';

const id = (side: string, round: number, position: number) => `${side}-${round}-${position}`;

/** A regular single bracket for a power of two teams; `third`: with a match for third place. */
export function singleBracket(teams: number, third = false): ShapeMatch[] {
  const rounds = Math.log2(teams);
  const out: ShapeMatch[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let position = 1; position <= teams / 2 ** round; position++) {
      const last = round === rounds;
      out.push({ id: id('u', round, position), side: last ? 'final' : 'upper', round, position, nextWinner: last ? null : id('u', round + 1, Math.ceil(position / 2)) });
    }
  }
  if (third) out.push({ id: 'third', side: 'third_place', round: rounds, position: 1, nextWinner: null });
  return out;
}

/** A regular double bracket for a power of two teams. */
export function doubleBracket(teams: number): ShapeMatch[] {
  const rounds = Math.log2(teams);
  const lowerRounds = 2 * (rounds - 1);
  const out: ShapeMatch[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let position = 1; position <= teams / 2 ** round; position++) out.push({ id: id('u', round, position), side: 'upper', round, position, nextWinner: round === rounds ? 'final' : id('u', round + 1, Math.ceil(position / 2)) });
  }
  for (let round = 1; round <= lowerRounds; round++) {
    const matches = teams / 2 ** (Math.floor((round + 1) / 2) + 1);
    for (let position = 1; position <= matches; position++) {
      out.push({ id: id('l', round, position), side: 'lower', round, position, nextWinner: round === lowerRounds ? 'final' : id('l', round + 1, round % 2 ? position : Math.ceil(position / 2)) });
    }
  }
  return [...out, { id: 'final', side: 'final', round: 1, position: 1, nextWinner: null }];
}
