import { describe, expect, it } from 'vitest';
import { contest, cup, model, prize, stage } from '../testing/contest';
import { buildRace, needsStatistics, type PrizeTeam, type RaceFacts } from './race';

const teams = new Map<string, PrizeTeam>(['p', 'q', 'r', 's'].map((id) => [id, { id, name: id.toUpperCase(), logoUrl: null }]));
const bracket = (final: boolean) => contest({ stages: [stage({ id: 'cup', kind: 'bracket' })], matches: cup(final) });
const season = model([
  { id: 'anna', role: 'Mid', kills: [35, 1, 1, 1], score: [10, 10, 10, 10], matchId: 'f' },
  { id: 'ola', role: 'Hard Support', kills: [2, 2, 2, 2], score: [13, 13, 13, 14], matchId: 's1' },
]);
const facts = (final: boolean, over: Partial<RaceFacts> = {}): RaceFacts => ({ contest: bracket(final), teams, outOfPlay: new Set(), model: season, ...over });

// The full pool of the prototype: money and things for places, four special prizes.
const place = (from: number, to: number) => ({ kind: 'place', from, to });
const POOL = [
  prize({ id: '1', rule: place(1, 1), details: null, description: 'Do podziału w drużynie', amount: 5000, currency: 'PLN' }),
  prize({ id: '2', rule: place(1, 1), details: 'DM 5 Blink S', quantity: 5, imageUrl: '/mouse.webp' }),
  prize({ id: '3', rule: place(2, 2), details: null, amount: 2500, currency: 'PLN' }),
  prize({ id: '4', rule: place(3, 4), details: 'Dyplom', quantity: 5 }),
  prize({ id: '5', rule: { kind: 'final-mvp' }, category: 'MVP finału' }),
  prize({ id: '6', rule: { kind: 'statistic', metric: 'kills', by: 'game' }, category: 'Rzeźnik' }),
  prize({ id: '7', rule: { kind: 'statistic', metric: 'score', by: 'average', role: 'support' }, category: 'Najlepszy support' }),
  prize({ id: '8', rule: { kind: 'hand', how: 'Losowanie na streamie po finale' }, category: 'Dla widza' }),
];
const kinds = (list: ReturnType<typeof buildRace>) => list.map((l) => l.now.kind);

describe('the race for a full pool', () => {
  it('has one line for each rule, with all its prizes', () => {
    const lines = buildRace(POOL, facts(false));
    expect(lines.map((l) => [l.rule?.kind, l.title, l.items.length])).toEqual([
      ['place', '', 2], ['place', '', 1], ['place', '', 1], ['final-mvp', 'MVP finału', 1], ['statistic', 'Rzeźnik', 1],
      ['statistic', 'Najlepszy support', 1], ['hand', 'Dla widza', 1],
    ]);
    expect(lines[0].items).toEqual([
      { id: '1', name: null, note: 'Do podziału w drużynie', written: false, quantity: null, money: { amount: 5000, currency: 'PLN' }, imageUrl: null },
      { id: '2', name: 'DM 5 Blink S', note: null, written: false, quantity: 5, money: null, imageUrl: '/mouse.webp' },
    ]);
  });

  it('says before the final who can win the first place, who leads, and nothing about the rest', () => {
    const lines = buildRace(POOL, facts(false));
    expect(kinds(lines)).toEqual(['running', 'open', 'open', 'open', 'leaders', 'leaders', 'open']);
    expect(lines[0].now).toMatchObject({ teams: [{ id: 'p' }, { id: 'r' }], of: 4 });
    expect(lines[4].now).toMatchObject({ leaders: [{ name: 'anna', value: '35', first: true }, { name: 'ola', first: false }] });
    expect(lines[5].now).toMatchObject({ leaders: [{ name: 'ola', value: '13.3' }] });
  });

  it('names every winner after it, but the one the organizer decides', () => {
    const lines = buildRace(POOL, facts(true));
    expect(kinds(lines)).toEqual(['won', 'won', 'won', 'leaders', 'leaders', 'leaders', 'open']);
    expect(lines.slice(0, 3).map((l) => (l.now.kind === 'won' ? l.now.teams.map((t) => t.id) : []))).toEqual([['p'], ['r'], ['q', 's']]);
    expect(lines[3].now).toMatchObject({ leaders: [{ name: 'anna', value: '40.0' }] });
  });

  it('has nobody yet before the draw and without statistics', () => {
    expect(kinds(buildRace(POOL, facts(false, { contest: contest({ stages: [stage({ id: 'cup', kind: 'bracket' })] }), model: null })))).toEqual(Array(7).fill('open'));
  });
});

describe('a prize given by hand', () => {
  const hand = (over: object) => buildRace([prize({ id: 'h', category: 'Dla widza', rule: { kind: 'hand', how: 'Głosowanie' }, ...over })], facts(true))[0].now;
  it('goes to a written name, a player or a team', () => {
    expect(hand({ winnerName: 'widz_z_czatu' })).toEqual({ kind: 'name', name: 'widz_z_czatu' });
    expect(hand({ winnerTeamId: 'q' })).toEqual({ kind: 'won', teams: [teams.get('q')] });
    expect(hand({ winnerPlayer: { id: '7', name: 'Ola', teamId: 'q', avatarUrl: null } })).toEqual({ kind: 'player', leader: { playerId: '7', name: 'Ola', teamId: 'q', avatarUrl: null } });
  });
});

describe('rows from the old platform', () => {
  it('stand as lines: a place read off the category, anything else in its own words', () => {
    const lines = buildRace([
      prize({ id: 'a', category: '1. miejsce', details: null, description: '1500 zł i puchar' }),
      prize({ id: 'b', category: 'MVP', details: 'Mysz', description: 'dla najlepszego gracza' }),
    ], facts(true));
    expect(lines.map((l) => [l.rule, l.title, l.items[0].name, l.items[0].note, l.now.kind])).toEqual([
      [{ kind: 'place', from: 1, to: 1 }, '', '1500 zł i puchar', null, 'won'],
      [null, 'MVP', 'Mysz', 'dla najlepszego gracza', 'open'],
    ]);
  });
});

it('the statistics are read only for a prize that needs them', () => {
  expect(needsStatistics(POOL)).toBe(true);
  expect(needsStatistics(POOL.slice(0, 4))).toBe(false);
});
