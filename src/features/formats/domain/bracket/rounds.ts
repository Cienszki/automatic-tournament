// Which round of a bracket a match is, decided in one place for every page: the final, the
// semifinals, a side's final, or its number on its side. The words come from the message catalogue
// (`rounds.*`), unless the organizer stored a name for the round. Pure.

export type BracketSide = 'upper' | 'lower' | 'final' | 'wildcard' | 'third_place';

export interface RoundMatch {
  id: string;
  side: string | null;
  round: number;
  nextWinnerMatchId: string | null;
}

export type RoundKind =
  | 'grandFinal' | 'final' | 'third' | 'semifinal' | 'quarterfinal' | 'eighthfinal'
  | 'upperFinal' | 'lowerFinal' | 'round' | 'upper' | 'lower' | 'wildcard';

export interface BracketRound {
  kind: RoundKind;
  /** The round's number on its side. */
  n: number;
  /** The round in English, as an address says it (`semifinal`, `upper-round-2`); one per round. */
  key: string;
  /** The name the organizer gave this round, when one is stored. */
  name: string | null;
}

const KEYS: Record<RoundKind, (n: number) => string> = {
  grandFinal: () => 'final', final: () => 'final', third: () => 'third-place', semifinal: () => 'semifinal', quarterfinal: () => 'quarterfinal',
  eighthfinal: () => 'round-of-16', upperFinal: () => 'upper-final', lowerFinal: () => 'lower-final',
  round: (n) => `round-${n}`, upper: (n) => `upper-round-${n}`, lower: (n) => `lower-round-${n}`, wildcard: (n) => (n > 1 ? `wildcard-round-${n}` : 'wildcard'),
};

/** The names of a single bracket's last rounds, from the final back, with how many matches each has. */
const LAST_ROUNDS: readonly { kind: RoundKind; matches: number }[] = [
  { kind: 'semifinal', matches: 2 }, { kind: 'quarterfinal', matches: 4 }, { kind: 'eighthfinal', matches: 8 },
];

/**
 * Every match's round, by match id. A single bracket's last rounds have names only while the
 * bracket is regular (two matches lead to the final, four to those); an earlier round, or one of a
 * bracket with another shape, is numbered.
 */
export function bracketRounds(matches: readonly RoundMatch[], names: Readonly<Record<string, string>> = {}): Map<string, BracketRound> {
  const double = matches.some((m) => m.side === 'lower');
  const main = matches.filter((m) => m.side !== 'third_place' && m.side !== 'wildcard');
  const last = Math.max(0, ...main.map((m) => m.round));
  const isFinal = (m: RoundMatch) => m.side === 'final' || (m.side !== 'lower' && m.round === last && !m.nextWinnerMatchId);
  const finals = main.filter(isFinal);
  const named = new Map<string, RoundKind>();
  if (!double && finals.length === 1) {
    let into = new Set([finals[0].id]);
    for (const step of LAST_ROUNDS) {
      const feeders = main.filter((m) => m.nextWinnerMatchId && into.has(m.nextWinnerMatchId));
      if (feeders.length !== step.matches) break;
      for (const m of feeders) named.set(m.id, step.kind);
      into = new Set(feeders.map((m) => m.id));
    }
  }
  const kindOf = (m: RoundMatch): RoundKind => {
    if (m.side === 'third_place') return 'third';
    if (m.side === 'wildcard') return 'wildcard';
    if (finals.includes(m)) return double ? 'grandFinal' : 'final';
    const toFinal = double && finals.some((f) => f.id === m.nextWinnerMatchId);
    if (m.side === 'lower') return toFinal ? 'lowerFinal' : 'lower';
    return toFinal ? 'upperFinal' : named.get(m.id) ?? (double ? 'upper' : 'round');
  };
  return new Map(matches.map((m) => {
    const kind = kindOf(m);
    const key = KEYS[kind](m.round);
    return [m.id, { kind, n: m.round, key, name: names[key]?.trim() || null }];
  }));
}
