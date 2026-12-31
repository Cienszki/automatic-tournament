import { describe, expect, it } from 'vitest';
import { contest, cup, model, prize, stage } from '../testing/contest';
import { buildRace, needsStatistics, prizesPlace, type PrizeTeam, type RaceFacts } from './race';

const teams = new Map<string, PrizeTeam>(['p', 'q', 'r', 's'].map((id) => [id, { id, slug: `druzyna-${id}`, name: id.toUpperCase(), tag: null, logoUrl: null }]));
const bracket = (final: boolean) => contest({ stages: [stage({ id: 'cup', kind: 'bracket' })], matches: cup(final) });
const season = model([
  { id: 'anna', role: 'Mid', kills: [35, 1, 1, 1], score: [10, 10, 10, 10], matchId: 'f' },
  { id: 'ola', role: 'Hard Support', kills: [2, 2, 2, 2], score: [13, 13, 13, 14], matchId: 's1' },
]);
const facts = (final: boolean, over: Partial<RaceFacts> = {}): RaceFacts => ({ contest: bracket(final), teams, players: { 'q:7': 'ola' }, outOfPlay: new Set(), thrownOut: new Set(), model: season, ...over });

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
    const player = { id: '7', name: 'Ola', teamId: 'q', avatarUrl: null };
    expect(hand({ winnerPlayer: player })).toEqual({ kind: 'player', player: { ...player, to: { kind: 'player', team: 'druzyna-q', id: 'ola' } } });
    // One who has left the team since then has no panel there: the team's page is the nearest.
    expect(hand({ winnerPlayer: { ...player, id: '8' } })).toMatchObject({ player: { to: { kind: 'team', id: 'druzyna-q' } } });
  });

  it('keeps a winner without a known name, instead of the one the statistics point at', () => {
    const player = { id: '7', name: null, teamId: null, avatarUrl: null };
    const [line] = buildRace([prize({ id: 'k', category: 'Rzeźnik', rule: { kind: 'statistic', metric: 'kills', by: 'game' }, winnerPlayer: player })], facts(true));
    expect(line.now).toEqual({ kind: 'player', player: { ...player, to: null } });
  });

  it('shows each winner beside the prize they won, and prizes of one winner together', () => {
    const viewer = (id: string, winnerName: string | null) => prize({ id, category: 'Dla widza', rule: { kind: 'hand', how: 'Losowanie' }, winnerName });
    const lines = buildRace([viewer('a', 'ala'), viewer('b', 'olo'), viewer('c', 'ala'), viewer('d', null)], facts(true));
    expect(lines.map((l) => [l.items.map((i) => i.id), l.now])).toEqual([
      [['a', 'c'], { kind: 'name', name: 'ala' }], [['b'], { kind: 'name', name: 'olo' }], [['d'], { kind: 'open' }],
    ]);
    expect(new Set(lines.map((l) => l.key)).size).toBe(3);
    const shared = buildRace([prize({ id: 'q', rule: place(3, 4), winnerTeamId: 'q' }), prize({ id: 's', rule: place(3, 4), winnerTeamId: 's' })], facts(true));
    expect(shared.map((l) => [l.items[0].id, l.now])).toEqual([['q', { kind: 'won', teams: [teams.get('q')] }], ['s', { kind: 'won', teams: [teams.get('s')] }]]);
  });
});

describe('a team that was thrown out', () => {
  const winners = (over: Partial<RaceFacts>) => buildRace([1, 2].map((n) => prize({ id: `${n}`, rule: place(n, n) })).concat(prize({ id: '3', rule: place(3, 4) })), facts(true, over))
    .map((l) => (l.now.kind === 'won' ? l.now.teams.map((t) => t.id) : l.now.kind));

  it('wins no place, and nobody moves up', () => {
    expect(winners({ thrownOut: new Set(['p']), outOfPlay: new Set(['p']) })).toEqual(['open', ['r'], ['q', 's']]);
    expect(winners({ thrownOut: new Set(['q']), outOfPlay: new Set(['q']) })).toEqual([['p'], ['r'], ['s']]);
  });

  it('is not one that was only knocked out', () => {
    expect(winners({ outOfPlay: new Set(['r', 'q', 's']) })).toEqual([['p'], ['r'], ['q', 's']]);
  });
});

it("a prize's picture is a safe address or none", () => {
  const picture = (imageUrl: string) => buildRace([prize({ id: 'x', imageUrl })], facts(true))[0].items[0].imageUrl;
  expect([picture('javascript:alert(1)'), picture('http://img.test/a.png'), picture('https://img.test/a.png')]).toEqual([null, null, 'https://img.test/a.png']);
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

it('one or two prizes stand on Start; three, or none yet, have their page', () => {
  expect([0, 1, 2, 3, 7].map(prizesPlace)).toEqual(['page', 'start', 'start', 'page', 'page']);
});

it('the statistics are read only for a prize that needs them', () => {
  expect(needsStatistics(POOL)).toBe(true);
  expect(needsStatistics(POOL.slice(0, 4))).toBe(false);
});
