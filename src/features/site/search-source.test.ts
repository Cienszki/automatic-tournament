// The search index's rows in words: the places a tournament has, its groups, the schedule's own part
// taken as it is, and the stats pages only once a match is played.
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import messages from '../../../messages/pl.json';
import { buildSearchIndex, search } from './domain/search';
import type { SearchRows } from './queries';
import { searchSourceOf, type SearchContext, type Translate } from './search-source';

const t: Translate = (key, values) => (values ? `${key}(${Object.values(values).join(',')})` : key);
const ctx = (over: Partial<SearchContext> = {}): SearchContext => ({
  format: 'swiss', schedule: { played: false, matches: [], steps: [] }, features: { pickem: false, fantasy: false, cards: false }, prizes: false, tables: [{ kind: 'tables' }], groupSlug: (id) => `slug-${id}`, ...over,
});
const rows = (o: Partial<SearchRows> = {}): SearchRows => ({ teams: [], players: [], groups: [], rules: [], ...o });
const steps = (r: SearchRows, c: SearchContext) => searchSourceOf(r, c, t).steps.map((x) => [x.place, x.title]);

describe('the search index', () => {
  it('lists groups only where a stage has more than one', () => {
    const groups = [{ id: 'g1', name: 'Grupa A', stageId: 's' }, { id: 'g2', name: 'Grupa B', stageId: 's' }, { id: 'only', name: 'Liga', stageId: 'x' }];
    expect(steps(rows({ groups }), ctx({ format: 'mmr-limited' }))).toEqual([[{ kind: 'group', id: 'slug-g1' }, 'Grupa A'], [{ kind: 'group', id: 'slug-g2' }, 'Grupa B']]);
  });

  it('lists the places this tournament has, and only those', () => {
    const titles = (c: SearchContext, r = rows()) => searchSourceOf(r, c, t).sections.map((x) => x.place.kind);
    expect(titles(ctx())).toEqual(['schedule', 'tables', 'teams', 'stats', 'prep', 'privacy']);
    expect(titles(ctx({ features: { pickem: true, fantasy: true, cards: true }, prizes: true }), rows({ rules: [{ id: 'r', title: 'R' }] })))
      .toEqual(['schedule', 'tables', 'teams', 'stats', 'prep', 'pickem', 'fantasy', 'cards', 'rules', 'prizes', 'privacy']);
  });

  it("names Tabela's pages: a Swiss chart is Drabinka, a bracket the playoffs", () => {
    const titles = (tables: SearchContext['tables']) => searchSourceOf(rows(), ctx({ tables }), t).sections.slice(1, 1 + tables.length).map((x) => [x.place.kind, x.title, x.sub]);
    expect(titles([{ kind: 'swiss' }, { kind: 'tables' }, { kind: 'lan' }])).toEqual([['swiss', 'words.bracket', 'places.swiss'], ['tables', 'places.table', ''], ['lan', 'places.lan', '']]);
    expect(titles([{ kind: 'tables' }, { kind: 'bracket' }])).toEqual([['tables', 'places.table', ''], ['bracket', 'places.playoffs', 'words.bracket']]);
  });

  it('finds a page by the word of the rail and by the word of its tab', () => {
    const say: Translate = (key) => createTranslator({ locale: 'pl', messages, namespace: 'site' })(key as never);
    const found = (c: SearchContext, r: SearchRows, query: string) => search(buildSearchIndex(searchSourceOf(r, c, say)), query)[0]?.items[0];
    const groups = [{ id: 'g1', name: 'Grupa A', stageId: 's' }, { id: 'g2', name: 'Grupa B', stageId: 's' }];
    const cup = ctx({ format: 'mmr-limited', tables: [{ kind: 'tables' }, { kind: 'bracket' }] });
    expect(found(cup, rows({ groups }), 'tabela')).toMatchObject({ title: 'Grupy', place: { kind: 'tables' } });
    expect(found({ ...cup, format: 'league' }, rows({ groups }), 'tabela')).toMatchObject({ title: 'Dywizje', place: { kind: 'tables' } });
    expect(found(cup, rows({ groups }), 'drabinka')).toMatchObject({ title: 'Playoffy', place: { kind: 'bracket' } });
    const swiss = ctx({ tables: [{ kind: 'swiss' }, { kind: 'tables' }, { kind: 'lan' }] });
    expect(found(swiss, rows(), 'swiss')).toMatchObject({ title: 'Drabinka', sub: 'Swiss', place: { kind: 'swiss' } });
    expect(found(swiss, rows(), 'tabela')).toMatchObject({ title: 'Tabela', sub: '', place: { kind: 'tables' } });
  });

  it("takes the schedule's matches and steps as they are, before the groups", () => {
    const schedule = { played: false, matches: [{ id: 'a-vs-b', teamA: 'a', teamB: 'b', sub: 'Runda 1' }], steps: [{ place: { kind: 'schedule' as const, step: 'round-1' }, title: 'Runda 1', sub: '' }] };
    const source = searchSourceOf(rows({ groups: [{ id: 'g1', name: 'A', stageId: 's' }, { id: 'g2', name: 'B', stageId: 's' }] }), ctx({ schedule }), t);
    expect(source.matches).toEqual(schedule.matches);
    expect(source.steps.map((x) => x.place.kind)).toEqual(['schedule', 'group', 'group']);
  });

  it('names a rules section by its word in the address', () => {
    expect(searchSourceOf(rows({ rules: [{ id: '2f2h', title: 'Spóźnienia' }, { id: 'x9', title: '3. Kary' }] }), ctx(), t).rules)
      .toEqual([{ id: 'spoznienia', title: 'Spóźnienia' }, { id: 'kary', title: 'Kary' }]);
  });

  it('lists the stats pages only once a match is played', () => {
    expect(searchSourceOf(rows(), ctx(), t).statsPages).toEqual([]);
    const played = searchSourceOf(rows(), ctx({ format: 'league', schedule: { played: true, matches: [], steps: [] } }), t).statsPages;
    expect(played).toHaveLength(23);
    expect(played.find((p) => p.id === 'druzyna-tygodnia')?.title).toBe('Drużyna kolejki');
  });
});
