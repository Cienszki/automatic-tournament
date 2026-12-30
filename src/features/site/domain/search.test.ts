import { describe, expect, it } from 'vitest';
import { buildSearchIndex, fold, nearest, search, type SearchSource } from './search';

const SOURCE: SearchSource = {
  sections: [{ place: { kind: 'schedule' }, title: 'Terminarz' }, { place: { kind: 'rules' }, title: 'Regulamin' }],
  teams: [
    { id: 'st', slug: 'statek', name: 'Statek', tag: 'STK', logoUrl: 'https://x/st.png' },
    { id: 'bo', slug: 'bociarnia', name: 'Bociarnia', tag: null, logoUrl: null },
    { id: 'zo', slug: 'zolwie-ninja', name: 'Żółwie Ninja', tag: 'ŻN', logoUrl: null },
  ],
  players: [{ teamId: 'st', slug: 'doge', name: 'Doge' }, { teamId: 'zo', slug: 'lukasz', name: 'Łukasz' }, { teamId: 'gone', slug: 'nikt', name: 'Nikt' }],
  matches: [
    { id: 'm1', teamA: 'st', teamB: 'bo', sub: '2:1, 14 czerwca' },
    { id: 'm2', teamA: 'st', teamB: null, sub: '' },
  ],
  steps: [{ place: { kind: 'schedule', step: 'round-2' }, title: 'Runda 2', sub: 'Swiss' }],
  statsPages: [{ id: 'rekordy', title: 'Rekordy', blurb: 'Najlepsze pojedyncze występy' }],
  rules: [{ id: 'kary', title: 'Kary' }],
};

describe('the search index', () => {
  const index = buildSearchIndex(SOURCE);

  it('holds every kind of thing that has an address, and only things with one', () => {
    const groups = index.items.map((i) => i.group);
    expect(new Set(groups)).toEqual(new Set(['sections', 'teams', 'players', 'matches', 'steps', 'stats', 'rules']));
    // A player of an unknown team and a match without both teams are left out.
    expect(index.items.find((i) => i.title === 'Nikt')).toBeUndefined();
    expect(index.items.filter((i) => i.group === 'matches')).toHaveLength(1);
    expect(index.items.find((i) => i.group === 'players' && i.title === 'Doge')).toMatchObject({ sub: 'Statek', place: { kind: 'player', team: 'statek', id: 'doge' }, image: 'https://x/st.png' });
    expect(index.items.find((i) => i.group === 'teams' && i.title === 'Statek')).toMatchObject({ place: { kind: 'team', id: 'statek' } });
  });

  it('finds a match by both teams, in any order of words', () => {
    const [first] = search(index, 'Statek Bociarnia');
    expect(first.group).toBe('matches');
    expect(first.items[0]).toMatchObject({ title: 'Statek – Bociarnia', place: { kind: 'match', id: 'm1' } });
    expect(search(index, 'bociarnia statek')[0].items[0].title).toBe('Statek – Bociarnia');
  });

  it('makes Polish letters optional', () => {
    expect(fold('Żółwie Ninja')).toBe('zolwie ninja');
    expect(search(index, 'zolw')[0].items[0].title).toBe('Żółwie Ninja');
    expect(search(index, 'lukasz')[0].items[0].title).toBe('Łukasz');
  });

  it('ranks the start of a name above its middle, and needs every word to match', () => {
    const teams = search(index, 'sta').find((g) => g.group === 'teams');
    expect(teams?.items[0].title).toBe('Statek');
    expect(search(index, 'statek nope')).toEqual([]);
    expect(search(index, '   ')).toEqual([]);
  });

  it('offers the closest names for a typo: a swapped, missing, added or wrong letter', () => {
    const names = (query: string) => nearest(index, query).map((i) => i.title);
    expect(search(index, 'bocairnia')).toEqual([]);
    expect(names('bocairnia')).toEqual(['Bociarnia']);
    expect(names('bocarnia')).toEqual(['Bociarnia']);
    expect(names('statekk')).toEqual(['Statek']);
    expect(names('lukosz')).toEqual(['Łukasz']);
    // As far as it is typed.
    expect(names('bocai')).toEqual(['Bociarnia']);
    // Two teams are a match.
    expect(names('sttaek bocairnia')).toEqual(['Statek – Bociarnia']);
  });

  it('offers nothing for what is close to nothing, for short words, and never another number', () => {
    for (const query of ['qwertyuiop', 'xz', 'runda 7', '   ']) expect(nearest(index, query), query).toEqual([]);
  });

  it('finds steps, stats pages and rules sections', () => {
    expect(search(index, 'runda 2')[0].items[0].place).toEqual({ kind: 'schedule', step: 'round-2' });
    expect(search(index, 'rekordy')[0].items[0].place).toEqual({ kind: 'stats-page', id: 'rekordy' });
    expect(search(index, 'kary')[0].items[0].place).toEqual({ kind: 'rules', section: 'kary' });
  });

  it('caps each group', () => {
    const many = buildSearchIndex({ ...SOURCE, teams: Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, slug: `team-${i}`, name: `Team ${i}`, tag: null, logoUrl: null })) });
    expect(search(many, 'team', 5)[0].items).toHaveLength(5);
  });
});
