import { describe, expect, it } from 'vitest';
import { exampleQuestions } from './examples';
import { buildRulebook } from './rulebook';

const book = (...bodies: string[]) => buildRulebook([{
  id: 's', title: 'Zasady', position: 1, paragraphs: bodies.map((body, i) => ({ id: `p${i}`, parentId: null, position: i, body, commentary: null })),
}]);

describe('exampleQuestions', () => {
  it('offers only what the rulebook speaks about', () => {
    expect(exampleQuestions(book('Drużyna może się **spóźnić** 15 minut.', 'Gracz rezerwowy wymaga zgody.'))).toEqual(['late', 'standin']);
    expect(exampleQuestions(book('Bądźcie dla siebie mili.'))).toEqual([]);
    expect(exampleQuestions([])).toEqual([]);
  });

  it('asks once who goes through, about the LAN where there is one', () => {
    expect(exampleQuestions(book('Do playoffów awansują dwie drużyny.'))).toEqual(['advance']);
    expect(exampleQuestions(book('Do playoffów awansują dwie drużyny.', 'Na finały LAN awansują cztery.'))).toEqual(['lan']);
    expect(exampleQuestions(book('Awansują na finały LAN: dwie drużyny.'))).toEqual(['lan']);
  });
});
