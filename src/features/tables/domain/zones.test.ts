import { describe, expect, it } from 'vitest';
import type { CutLine } from '@/features/formats';
import { zonesOf } from './zones';

const line = (after: number, kind: 'playoffs' | 'stay' | 'out'): CutLine => ({ after, kind, tone: kind === 'playoffs' ? 'in' : 'out' });
const cut = (rows: number, lines: CutLine[]) => zonesOf(rows, lines).map((z) => [z.line?.kind ?? null, z.from, z.to]);

describe('the parts of a table', () => {
  it('end where a line says something else of the teams under it', () => {
    expect(cut(8, [line(3, 'playoffs'), line(6, 'stay'), line(8, 'out')])).toEqual([['playoffs', 0, 3], ['stay', 3, 6], ['out', 6, 8]]);
  });

  it('are one without lines, and what no line speaks of comes last without a name', () => {
    expect(cut(5, [])).toEqual([[null, 0, 5]]);
    expect(cut(5, [line(2, 'playoffs')])).toEqual([['playoffs', 0, 2], [null, 2, 5]]);
    expect(cut(0, [])).toEqual([]);
  });

  it('are never empty nor longer than the table', () => {
    expect(cut(3, [line(3, 'playoffs'), line(3, 'stay'), line(9, 'out')])).toEqual([['playoffs', 0, 3]]);
  });
});
