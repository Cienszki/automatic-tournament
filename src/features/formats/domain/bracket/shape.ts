// A bracket's shape: every match in its column, left to right in time, and its height in slots, so
// that a match stands level with the matches its teams come from and the lines between them stay
// short. Single elimination: the rounds, then the final (the match for third place under it).
// Double elimination: the upper bracket above, the lower below, the upper rounds spread over the
// lower's columns, the grand final after both. A wild card round comes first. Pure.

import type { BracketRound } from './rounds';

export type BracketSection = 'upper' | 'lower' | 'wildcard' | 'final' | 'third';
export type BracketBand = 'upper' | 'lower';

export interface ShapeMatch {
  id: string;
  side: string | null;
  round: number;
  position: number;
  /** The match its winner plays next. */
  nextWinner: string | null;
}

export interface PlacedMatch {
  id: string;
  section: BracketSection;
  col: number;
  /** Middle of the match, in slots from the top of the bracket: the upper band's first, then the lower's. */
  y: number;
  /** How much of the space between the two bands lies above it: 0 in the upper band, 1 in the lower, between them for the grand final. */
  drop: number;
}

/** The name over a column of a band: that of the round of one of its matches. */
export interface ColumnHeading { col: number; band: BracketBand; matchId: string }

export interface BracketShape {
  placed: PlacedMatch[];
  cols: number;
  /** Slots of the upper (or only) band, then of the lower one. */
  upper: number;
  lower: number;
  headings: ColumnHeading[];
  /** Whether the bracket has two bands with names ("Górna drabinka", "Dolna drabinka"). */
  bands: boolean;
  /** Winner lines: from a match to the match its winner plays next. */
  links: { from: string; to: string }[];
}

export function sectionOf(m: Pick<ShapeMatch, 'side' | 'nextWinner'>): BracketSection {
  if (m.side === 'third_place') return 'third';
  if (m.side === 'lower') return 'lower';
  if (m.side === 'wildcard') return 'wildcard';
  return m.side === 'final' || !m.nextWinner ? 'final' : 'upper';
}

const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;

interface Sections {
  of: (s: BracketSection) => ShapeMatch[];
  rounds: Record<'upper' | 'lower' | 'wildcard', number[]>;
  feeders: (id: string) => ShapeMatch[];
}

function sections(matches: readonly ShapeMatch[]): Sections {
  const of = (s: BracketSection) => matches.filter((m) => sectionOf(m) === s).sort((a, b) => a.round - b.round || a.position - b.position);
  const rounds = (s: BracketSection) => [...new Set(of(s).map((m) => m.round))];
  return { of, rounds: { upper: rounds('upper'), lower: rounds('lower'), wildcard: rounds('wildcard') }, feeders: (id) => matches.filter((m) => m.nextWinner === id) };
}

/** Each match's column, and the final's. */
function columns({ of, rounds }: Sections) {
  const lead = rounds.wildcard.length;
  const [last, lower] = [rounds.upper.length - 1, rounds.lower.length];
  const upper = (i: number) => lead + (lower ? (last > 0 ? Math.round((i * (lower - 1)) / last) : 0) : i);
  const col = new Map<string, number>();
  for (const m of of('wildcard')) col.set(m.id, rounds.wildcard.indexOf(m.round));
  for (const m of of('upper')) col.set(m.id, upper(rounds.upper.indexOf(m.round)));
  for (const m of of('lower')) col.set(m.id, lead + rounds.lower.indexOf(m.round));
  const final = Math.max(lead - 1, ...col.values()) + 1;
  for (const m of [...of('final'), ...of('third')]) col.set(m.id, final);
  return { col, final, upper, lower: (i: number) => lead + i };
}

/**
 * The first matches of a band stand one under another; every later one level with the matches of its
 * band that feed it, a wild card level with the match it feeds.
 */
function heights({ of, feeders }: Sections) {
  const at = new Map<string, { y: number; drop: number }>();
  const band = (s: BracketBand, offset: number, drop: number): number => {
    let slots = 0;
    for (const m of of(s)) {
      const from = feeders(m.id).filter((x) => sectionOf(x) === s && at.has(x.id));
      at.set(m.id, { y: from.length ? mean(from.map((x) => at.get(x.id)!.y)) : offset + slots++ + 0.5, drop });
    }
    return slots;
  };
  const upper = band('upper', 0, 0);
  const lower = band('lower', upper, 1);
  const beside = new Map<string, number>();
  for (const m of of('wildcard')) {
    const to = m.nextWinner ? at.get(m.nextWinner) : undefined;
    // Wild cards that feed the same match stand one under another.
    const nth = beside.get(m.nextWinner ?? '') ?? 0;
    beside.set(m.nextWinner ?? '', nth + 1);
    at.set(m.id, { y: (to?.y ?? upper + lower + 0.5) + nth, drop: to?.drop ?? (lower ? 1 : 0) });
  }
  for (const m of of('final')) {
    const from = feeders(m.id).flatMap((x) => at.get(x.id) ?? []);
    at.set(m.id, from.length ? { y: mean(from.map((x) => x.y)), drop: mean(from.map((x) => x.drop)) } : { y: Math.max(1, upper) / 2, drop: 0 });
  }
  const final = at.get(of('final')[0]?.id ?? '') ?? { y: 0.5, drop: 0 };
  // Under the final; how far is the drawing's own business (one card and a gap).
  for (const m of of('third')) at.set(m.id, final);
  return { at, upper, lower };
}

export function bracketShape(matches: readonly ShapeMatch[]): BracketShape {
  const s = sections(matches);
  const { col, final, ...column } = columns(s);
  const { at, upper, lower } = heights(s);
  const bands = lower > 0;
  const heading = (section: BracketSection, round: number | null, c: number, band: BracketBand): ColumnHeading[] => {
    const m = s.of(section).find((x) => round === null || x.round === round);
    return m ? [{ col: c, band, matchId: m.id }] : [];
  };
  const ids = new Set(matches.map((m) => m.id));
  return {
    placed: matches.map((m) => ({ id: m.id, section: sectionOf(m), col: col.get(m.id) ?? 0, ...at.get(m.id)! })),
    cols: final + (s.of('final').length || s.of('third').length ? 1 : 0),
    upper, lower, bands,
    headings: [
      ...s.rounds.upper.flatMap((r, i) => heading('upper', r, column.upper(i), 'upper')),
      ...s.rounds.lower.flatMap((r, i) => heading('lower', r, column.lower(i), 'lower')),
      ...s.rounds.wildcard.flatMap((r, i) => heading('wildcard', r, i, bands ? 'lower' : 'upper')),
      ...heading('final', null, final, 'upper'),
    ],
    links: matches.flatMap((m) => (m.nextWinner && ids.has(m.nextWinner) ? [{ from: m.id, to: m.nextWinner }] : [])),
  };
}

/** Whether the name over a column is the final's (it is lit). */
export const isFinalRound = (round: Pick<BracketRound, 'kind'>): boolean => round.kind === 'final' || round.kind === 'grandFinal';
