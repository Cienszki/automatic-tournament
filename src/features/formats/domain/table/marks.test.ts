import { describe, expect, it } from 'vitest';
import type { BracketRound, RoundKind } from '../bracket/rounds';
import { advancing, cutLines, placeMarks, type Highlight, type LinesInput } from './marks';

const round = (kind: RoundKind, n: number): BracketRound => ({ kind, n, key: kind, name: null });
const top = (count: number, color = '#ff0'): Highlight => ({ from: 'top', count, color });
const bottom = (count: number, color = '#800'): Highlight => ({ from: 'bottom', count, color });
const lines = (over: Partial<LinesInput>) => cutLines({ highlights: [], rows: 10, league: false, groups: 2, bracket: null, ...over });

describe('the organizer’s marks', () => {
  it('paints the places from both ends, several at one end one after another', () => {
    const marks = placeMarks([top(1, 'gold'), top(2, 'silver'), bottom(1, 'red'), bottom(1, 'pink')], 6);
    expect(marks.map((m) => m?.color ?? null)).toEqual(['gold', 'silver', 'silver', null, 'pink', 'red']);
    expect(marks[1]).toEqual({ color: 'silver', first: true, last: false });
    expect(marks[2]).toEqual({ color: 'silver', first: false, last: true });
    expect(marks[0]).toEqual({ color: 'gold', first: true, last: true });
  });

  it('never paints outside the table, and the first mark keeps a row two of them want', () => {
    expect(placeMarks([top(3, 'gold'), bottom(3, 'red')], 4).map((m) => m!.color)).toEqual(['gold', 'gold', 'gold', 'red']);
    expect(placeMarks([top(9, 'gold')], 2)).toHaveLength(2);
    expect(placeMarks([], 3)).toEqual([null, null, null]);
  });
});

describe('the lines of a group’s table', () => {
  it('are none when nothing says who goes on', () => {
    expect(lines({})).toEqual([]);
  });

  it('share the bracket’s size between the groups when the organizer marked nothing', () => {
    const bracket = { teams: 6, first: null };
    expect(lines({ rows: 5, bracket })).toEqual([{ after: 3, kind: 'playoffs', tone: 'in' }, { after: 5, kind: 'out', tone: 'out' }]);
    // A group that sends everybody on has no line.
    expect(lines({ rows: 3, bracket })).toEqual([]);
    expect(advancing({ highlights: [], groups: 2, bracket })).toBe(3);
  });

  it('follow the marks before the bracket’s size; each line speaks of the teams above it, the last under the whole table', () => {
    const highlights = [top(2), top(4), bottom(3)];
    const bracket = { teams: 6, first: null };
    expect(lines({ rows: 11, highlights, bracket })).toEqual([{ after: 6, kind: 'playoffs', tone: 'in' }, { after: 8, kind: 'stay', tone: 'out' }, { after: 11, kind: 'out', tone: 'out' }]);
    // When the two meet, one line says it.
    expect(lines({ rows: 9, highlights })).toEqual([{ after: 6, kind: 'playoffs', tone: 'in' }, { after: 9, kind: 'out', tone: 'out' }]);
    // Marks at the bottom alone say nothing about who goes on.
    expect(lines({ rows: 11, highlights: [bottom(3)], bracket })).toEqual([{ after: 8, kind: 'stay', tone: 'out' }, { after: 11, kind: 'out', tone: 'out' }]);
  });

  it('are two when the first mark skips the bracket’s first round', () => {
    const [eighth, quarter] = [round('eighthfinal', 1), round('quarterfinal', 2)];
    const bracket = { teams: 16, first: { byes: 4, round: eighth, next: quarter } };
    expect(lines({ rows: 11, highlights: [top(2), top(4)], bracket })).toEqual([
      { after: 2, kind: 'round', round: quarter, tone: 'step' }, { after: 6, kind: 'round', round: eighth, tone: 'in' }, { after: 11, kind: 'out', tone: 'out' },
    ]);
    // Free passes for somebody else: the marks are one line.
    expect(lines({ rows: 11, highlights: [top(1), top(5)], bracket })).toEqual([{ after: 6, kind: 'playoffs', tone: 'in' }, { after: 11, kind: 'out', tone: 'out' }]);
  });

  it('go up and down in a league, whatever bracket follows', () => {
    expect(lines({ rows: 8, league: true, highlights: [top(2), bottom(2)] })).toEqual([{ after: 2, kind: 'promotion', tone: 'in' }, { after: 6, kind: 'stay', tone: 'out' }, { after: 8, kind: 'relegation', tone: 'out' }]);
    expect(lines({ rows: 8, league: true, bracket: { teams: 8, first: null } })).toEqual([]);
  });
});
