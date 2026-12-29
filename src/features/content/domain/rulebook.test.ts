import { describe, expect, it } from 'vitest';
import { buildRulebook, excerpt, sectionOf, type RulebookRow } from './rulebook';

const p = (id: string, position: number, body: string, over = {}) => ({ id, position, body, parentId: null, commentary: null, ...over });
const ROWS: RulebookRow[] = [
  { id: 'later', title: '4. Kary', position: 4, paragraphs: [p('k1', 1, 'Zgodnie z pkt. 2.1 i pkt 9.9.')] },
  // Order numbers with a gap: the number shown is the place among the neighbours.
  { id: 'first', title: 'Spóźnienia ', position: 2, paragraphs: [
    p('b', 9, 'Drugi, patrz pkt. 2.1.1 oraz [pkt. 4.1](https://example.com).'), p('a', 3, 'Pierwszy'),
    p('a-sub', 1, 'Pod pierwszym', { parentId: 'a', commentary: 'Zobacz pkt. 4.1' }), p('lost', 1, 'Bez rodzica', { parentId: 'gone' }),
  ] },
  { id: 'again', title: 'Kary', position: 7, paragraphs: [] },
];

describe('the rulebook', () => {
  const book = buildRulebook(ROWS);
  it('numbers a section as the organizer did and a rule by its place', () => {
    expect(book.map((s) => [s.number, s.title, s.slug])).toEqual([[2, 'Spóźnienia', 'spoznienia'], [4, 'Kary', 'kary'], [7, 'Kary', 'kary-2']]);
    expect(book[0].rules.map((r) => [r.number, r.id, r.depth])).toEqual([['2.1', 'a', 0], ['2.1.1', 'a-sub', 1], ['2.2', 'b', 0]]);
  });

  it('links the rules a text names, but no unknown number and nothing already linked', () => {
    expect(book[1].rules[0].body).toBe('Zgodnie z pkt. [2.1](#rule-2.1) i pkt 9.9.');
    expect(book[0].rules[2].body).toBe('Drugi, patrz pkt. [2.1.1](#rule-2.1.1) oraz [pkt. 4.1](https://example.com).');
    expect(book[0].rules[1].commentary).toBe('Zobacz pkt. [4.1](#rule-4.1)');
  });

  it('finds a section by its word or its id', () => {
    expect(sectionOf(book, 'kary')?.id).toBe('later');
    expect(sectionOf(book, 'again')?.number).toBe(7);
    expect(sectionOf(book, 'nic')).toBeUndefined();
  });

  it('shortens a rule to one line of plain text', () => {
    expect(excerpt('**Ważne:** patrz [tu](https://x.pl)\n- punkt')).toBe('Ważne: patrz tu - punkt');
  });
});
