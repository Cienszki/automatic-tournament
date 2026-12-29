// A bracket round in words, the same on every page: the name the organizer gave it, else the plain
// name of its kind from the message catalogue (`rounds.*`). `t` is that namespace's translator. Pure.

import type { BracketRound } from './rounds';

export type RoundTranslator = (key: string, values?: Record<string, string | number>) => string;

/** "Finał", "Półfinał", "Górna drabinka, runda 2". */
export const roundName = (t: RoundTranslator, round: BracketRound): string => round.name ?? t(round.kind, { n: round.n });

/** The team an open slot waits for: "Zwycięzca półfinału", "Przegrany rundy 1 górnej drabinki". */
export function comesFrom(t: RoundTranslator, round: BracketRound, result: 'winner' | 'loser'): string {
  // A name the organizer typed cannot be declined, so it stands after a colon.
  if (round.name) return t(result === 'winner' ? 'winnerOfNamed' : 'loserOfNamed', { round: round.name });
  return t(result === 'winner' ? 'winnerOf' : 'loserOf', { round: t(`of.${round.kind}`, { n: round.n }) });
}

/** The name over a round's column: "Półfinały", "Runda 2", "Finał górnej". */
export const columnName = (t: RoundTranslator, round: BracketRound): string => round.name ?? t(`column.${round.kind}`, { n: round.n });

/** Where a loser comes down from, in the short room of an open slot: "z rundy 1", "z finału górnej". */
export const comesDownFrom = (t: RoundTranslator, round: BracketRound): string => round.name ?? t(`from.${round.kind}`, { n: round.n });
