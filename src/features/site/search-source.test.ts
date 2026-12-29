// The search index's rows in words: the steps named in English (`round-2`, `matchday-3`,
// `round-1-matchday-3`, `playoffs`, a day), the places a tournament has, a match's date or score in
// the tournament's language and time zone, and the stats pages only once a match is played.
import { describe, expect, it } from 'vitest';
import type { SearchRows } from './queries';
import { searchSourceOf, type SearchContext, type Translate } from './search-source';

const t: Translate = (key, values) => (values ? `${key}(${Object.values(values).join(',')})` : key);
const ctx = (over: Partial<SearchContext> = {}): SearchContext => ({
  locale: 'pl', timeZone: 'Europe/Warsaw', format: 'swiss', features: { pickem: false, fantasy: false, cards: false }, prizes: false, ...over,
});
type Match = SearchRows['matches'][number];
const match = (o: Partial<Match> & { id: string }): Match => ({
  stageKind: 'swiss', round: 1, matchday: null, teamAId: 'a', teamBId: 'b', status: 'scheduled', scoreA: null, scoreB: null, scheduledAt: null, ...o,
});
const rows = (o: Partial<SearchRows> = {}): SearchRows => ({ teams: [], players: [], matches: [], groups: [], rules: [], ...o });
const steps = (r: SearchRows, c: SearchContext) => searchSourceOf(r, c, t).steps.map((x) => [x.place, x.title]);

describe('the steps of the search index', () => {
  it('names Swiss rounds and the playoffs', () => {
    expect(steps(rows({ matches: [match({ id: '1', round: 2 }), match({ id: '2', round: 1 }), match({ id: '3', stageKind: 'bracket' })] }), ctx())).toEqual([
      [{ kind: 'schedule', step: 'round-1' }, 'steps.round(1)'],
      [{ kind: 'schedule', step: 'round-2' }, 'steps.round(2)'],
      [{ kind: 'schedule', step: 'playoffs' }, 'steps.playoffs'],
    ]);
  });

  it("names a league's matchdays, with their leg when there are two", () => {
    const one = rows({ matches: [match({ id: '1', stageKind: 'round_robin', matchday: 2 }), match({ id: '2', stageKind: 'round_robin', matchday: 1 })] });
    expect(steps(one, ctx({ format: 'league' })).map(([p]) => p)).toEqual([{ kind: 'schedule', step: 'matchday-1' }, { kind: 'schedule', step: 'matchday-2' }]);
    const two = rows({ matches: [match({ id: '1', stageKind: 'round_robin', matchday: 1 }), match({ id: '2', stageKind: 'round_robin', round: 2, matchday: 1 })] });
    expect(steps(two, ctx({ format: 'league' }))).toEqual([
      [{ kind: 'schedule', step: 'round-1-matchday-1' }, 'steps.roundMatchday(1,1)'],
      [{ kind: 'schedule', step: 'round-2-matchday-1' }, 'steps.roundMatchday(2,1)'],
    ]);
  });

  it("names an MMR-limited tournament's match days by the day in its time zone", () => {
    const late = rows({ matches: [match({ id: '1', stageKind: 'round_robin', scheduledAt: '2026-06-21T22:30:00.000Z' })] });
    const [[place, title]] = steps(late, ctx({ format: 'mmr-limited' }));
    expect(place).toEqual({ kind: 'schedule', step: '2026-06-22' });
    expect(title).toBe('poniedziałek, 22 cze');
  });

  it('lists groups only where a stage has more than one', () => {
    const groups = [{ id: 'g1', name: 'Grupa A', stageId: 's' }, { id: 'g2', name: 'Grupa B', stageId: 's' }, { id: 'only', name: 'Liga', stageId: 'x' }];
    expect(steps(rows({ groups }), ctx({ format: 'mmr-limited' }))).toEqual([[{ kind: 'group', id: 'g1' }, 'Grupa A'], [{ kind: 'group', id: 'g2' }, 'Grupa B']]);
  });
});

describe('the rest of the index', () => {
  it('lists the places this tournament has, and only those', () => {
    const titles = (c: SearchContext, r = rows()) => searchSourceOf(r, c, t).sections.map((x) => x.place.kind);
    expect(titles(ctx())).toEqual(['schedule', 'tables', 'teams', 'stats', 'prep', 'privacy']);
    expect(titles(ctx({ features: { pickem: true, fantasy: true, cards: true }, prizes: true }), rows({ rules: [{ id: 'r', title: 'R' }] })))
      .toEqual(['schedule', 'tables', 'teams', 'stats', 'prep', 'pickem', 'fantasy', 'cards', 'rules', 'prizes', 'privacy']);
  });

  it("gives a match its score and date, or only its date before it is played", () => {
    const source = searchSourceOf(rows({ matches: [
      match({ id: 'done', status: 'completed', scoreA: 2, scoreB: 0, scheduledAt: '2026-10-20T17:00:00.000Z' }),
      match({ id: 'next', scheduledAt: '2026-10-21T17:00:00.000Z' }), match({ id: 'open' }),
    ] }), ctx(), t);
    expect(source.matches.map((m) => m.sub)).toEqual(['2:0, wtorek, 20 paź', 'środa, 21 paź', '']);
  });

  it('names a rules section by its word in the address', () => {
    expect(searchSourceOf(rows({ rules: [{ id: '2f2h', title: 'Spóźnienia' }, { id: 'x9', title: '3. Kary' }] }), ctx(), t).rules)
      .toEqual([{ id: 'spoznienia', title: 'Spóźnienia' }, { id: 'kary', title: 'Kary' }]);
  });

  it('lists the stats pages only once a match is played', () => {
    expect(searchSourceOf(rows({ matches: [match({ id: '1' })] }), ctx(), t).statsPages).toEqual([]);
    const played = searchSourceOf(rows({ matches: [match({ id: '1', status: 'completed', scoreA: 1, scoreB: 0 })] }), ctx({ format: 'league' }), t).statsPages;
    expect(played).toHaveLength(23);
    expect(played.find((p) => p.id === 'druzyna-tygodnia')?.title).toBe('Drużyna kolejki');
  });
});
