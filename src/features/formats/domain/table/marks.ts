// Who goes on from a table: the organizer's own marks of the places (`groups.settings.highlights`),
// row by row, and the lines a table draws under the last place that goes on or over the first that
// drops. Pure; the words are the page's.

import type { BracketRound } from '../bracket/rounds';

export interface Highlight { color: string; count: number; from: 'top' | 'bottom' }

/** The mark of one place: the organizer's colour, and whether the row is the first or the last of its mark. */
export interface PlaceMark { color: string; first: boolean; last: boolean }

/** The organizer's marks row by row; several at one end follow one another, the first stands outermost. */
export function placeMarks(highlights: readonly Highlight[], rows: number): (PlaceMark | null)[] {
  const out: (PlaceMark | null)[] = Array.from({ length: rows }, () => null);
  let top = 0;
  let bottom = 0;
  for (const h of highlights) {
    const start = h.from === 'top' ? top : rows - bottom - h.count;
    for (let i = Math.max(0, start); i < Math.min(rows, start + h.count); i++) out[i] ??= { color: h.color, first: i === start, last: i === start + h.count - 1 };
    if (h.from === 'top') top += h.count; else bottom += h.count;
  }
  return out;
}

/** What a line of a table says. `round`: the teams above it enter the bracket in this round. */
export type LineMeaning = { kind: 'playoffs' | 'promotion' | 'relegation' | 'out' | 'lan' | 'qualifierFinal' | 'places' | 'stay' } | { kind: 'round'; round: BracketRound };

/**
 * A line under row `after` (1-based) says what happens to the teams above it, up to the line before:
 * they go on (`in`), go on a round further than the next ones or another way (`step`), or drop
 * (`out`). So the last one stands under the whole table. `stay`: nothing happens to them, a line
 * without words.
 */
export type CutLine = LineMeaning & { after: number; tone: 'in' | 'step' | 'out' };

/** The bracket after the groups, as far as the lines need it. */
export interface BracketAhead {
  /** How many teams play in it. */
  teams: number;
  /** Its first round and the one after it: how many of its first matches are free passes. */
  first: { byes: number; round: BracketRound; next: BracketRound } | null;
}

export interface LinesInput {
  highlights: readonly Highlight[];
  rows: number;
  /** A league's division: its teams go up and down, not on to a bracket. */
  league: boolean;
  /** How many groups the stage has. */
  groups: number;
  bracket: BracketAhead | null;
}

const count = (highlights: readonly Highlight[], from: Highlight['from']) => highlights.filter((h) => h.from === from).reduce((n, h) => n + h.count, 0);

/** Two marks at the top of groups whose bracket gives as many free passes: the first go a round further. */
function twoSteps({ highlights, groups, bracket }: LinesInput): CutLine[] | null {
  const tops = highlights.filter((h) => h.from === 'top');
  const first = bracket?.first;
  if (tops.length !== 2 || !first || first.byes !== tops[0].count * groups) return null;
  return [
    { after: tops[0].count, kind: 'round', round: first.next, tone: 'step' },
    { after: tops[0].count + tops[1].count, kind: 'round', round: first.round, tone: 'in' },
  ];
}

/** How many teams of each group go on: as the organizer marked them, else the bracket's size shared by the groups. */
export const advancing = ({ highlights, groups, bracket }: Pick<LinesInput, 'highlights' | 'groups' | 'bracket'>): number =>
  count(highlights, 'top') || (bracket && groups && !highlights.length ? Math.floor(bracket.teams / groups) : 0);

/**
 * The lines of a group's table. The organizer's own marks win (the places at the top that go on, at
 * the bottom that drop or go down); otherwise the bracket's size shared by the groups. A league's
 * division goes up and down; groups before a bracket go on to the playoffs.
 */
export function cutLines(input: LinesInput): CutLine[] {
  const { highlights, rows, league } = input;
  const [top, bottom] = [count(highlights, 'top'), count(highlights, 'bottom')];
  const out: CutLine[] = [];
  if (top > 0 && top < rows) out.push(...(twoSteps(input) ?? [{ after: top, kind: league ? 'promotion' as const : 'playoffs' as const, tone: 'in' as const }]));
  if (bottom > 0 && bottom < rows) {
    if (rows - bottom > top) out.push({ after: rows - bottom, kind: 'stay', tone: 'out' });
    out.push({ after: rows, kind: league ? 'relegation' : 'out', tone: 'out' });
  } else if (out.length && !league) out.push({ after: rows, kind: 'out', tone: 'out' });
  if (highlights.length || league) return out;
  const on = advancing(input);
  return on > 0 && on < rows ? [{ after: on, kind: 'playoffs', tone: 'in' }, { after: rows, kind: 'out', tone: 'out' }] : [];
}
