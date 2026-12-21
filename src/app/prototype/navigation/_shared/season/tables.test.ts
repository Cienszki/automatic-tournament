import { describe, expect, it } from 'vitest';
import type { Bundle } from '../types';
import { seasonAt } from './season';
import { formatPreview, linesOf, qualifierSections, tableLines } from './tables';
import { aBundle, day } from './testing';
import { buildWorld, type Group } from './world';

const seasonOf = (over: Partial<Bundle> = {}, at = day(2)) => seasonAt(buildWorld(aBundle(over)), at, { state: 'season' });
const group = (over: Partial<Group> = {}): Group => ({ id: 'A', slug: 'grupa-a', name: 'Grupa A', stageId: 'groups', tier: null, color: null, medalUrl: null, highlights: [], place: { kind: 'group', id: 'grupa-a' }, ...over });

describe('the lines of a group table', () => {
  it('draws none when nothing says who goes on', () => {
    const s = seasonOf();
    expect(tableLines(s, s.tables[0])).toEqual([]);
  });

  it("shares the bracket's size between the groups when the organizer marked nothing", () => {
    const bundle = aBundle();
    const s = seasonOf({ stages: bundle.stages.map((x) => (x.kind === 'bracket' ? { ...x, settings: { teams: 6 } } : x)) });
    expect(linesOf(s, group(), 5)).toEqual([{ after: 3, label: 'Awans do playoffów', tone: 'in' }]);
    // A group that sends everybody on has no line.
    expect(linesOf(s, group(), 3)).toEqual([]);
  });

  it("follows the organizer's marks: the last place that goes on, and the first that drops", () => {
    const s = seasonOf();
    const marks = [{ from: 'top' as const, color: '#ff0', count: 2 }, { from: 'top' as const, color: '#fff', count: 4 }, { from: 'bottom' as const, color: '#800', count: 3 }];
    expect(linesOf(s, group({ highlights: marks }), 11)).toEqual([
      { after: 6, label: 'Awans do playoffów', tone: 'in' },
      { after: 8, label: 'Odpadają', tone: 'out' },
    ]);
    // When the two meet, one line says it.
    expect(linesOf(s, group({ highlights: marks }), 9)).toEqual([{ after: 6, label: 'Awans do playoffów', tone: 'in' }]);
  });
});

describe('the format before the draw', () => {
  const s = seasonOf({}, day(-15));

  it('lists the stages in order with what each is', () => {
    const preview = formatPreview(s);
    expect(s.drawn).toBe(false);
    expect(preview.stages.map((x) => [x.name, x.kind])).toEqual([['Grupy', 'stage'], ['Playoffy', 'bracket']]);
    expect(preview.stages[0].detail).toBe('2 grupy');
  });

  it('draws the groups empty, as many rows as each will have', () => {
    const preview = formatPreview(s);
    expect(preview.tables.map((x) => [x.name, x.rows])).toEqual([['Grupa A', 2], ['Grupa B', 2]]);
    expect(preview.places).toBe(4);
    expect(preview.signedUp).toBeLessThan(4);
  });
});

describe('the LAN qualifier', () => {
  it('has no tables in another format', () => {
    expect(qualifierSections(seasonOf())).toEqual([]);
  });
});
