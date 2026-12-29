import { describe, expect, it } from 'vitest';
import { groupAt, withSlugs } from './group-slugs';

const slugs = withSlugs([{ id: 'x1', name: 'Grupa Żółta' }, { id: 'x2', name: 'Elite' }, { id: 'x3', name: 'ELITE' }, { id: 'x4', name: '★' }]);

describe("a group's address", () => {
  it('is its name; the second of one name gets a number, a name without letters a word', () => {
    expect(slugs.map((g) => g.slug)).toEqual(['grupa-zolta', 'elite', 'elite-2', 'group']);
  });

  it('is found by the name and by the id of the old addresses', () => {
    expect([groupAt(slugs, 'elite-2')?.id, groupAt(slugs, 'x3')?.id, groupAt(slugs, 'nope')]).toEqual(['x3', 'x3', null]);
  });
});
