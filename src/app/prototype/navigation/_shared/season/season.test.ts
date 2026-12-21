import { describe, expect, it } from 'vitest';
import { momentOf } from '../fixtures/moments';
import { seasonPlaces } from './season.test-places';
import { bestOf, recordOf } from './numbers';
import { canonical, exists, nearest, neighbours, titleOf } from './resolve';
import { search } from './search';
import { seasonAt } from './season';
import { matchContext } from './rounds';
import { fold, slugify, uniqueSlugs } from './slugs';
import { headlines, notifications } from './stories';
import { aBundle, day } from './testing';
import { HOUR } from './time';
import { buildWorld } from './world';

const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });

describe('a season at a moment', () => {
  it('hides what has not happened', () => {
    const s = at(2);
    expect(s.results.map((m) => m.id)).toEqual(['m2', 'm1']);
    const m3 = s.match('m3')!;
    expect([m3.status, m3.scoreA, m3.winnerId, m3.games.length]).toEqual(['upcoming', null, null, 0]);
    expect(s.nextMatch?.id).toBe('m3');
    expect(s.champion).toBeNull();
  });
  it('shows a live match with the games it has finished and the running one', () => {
    // m1 starts on day 0: game 1 until 0:30, game 2 from 1:00 to 1:30.
    const s = at(0, 1.25);
    expect(s.live.map((m) => m.id)).toEqual(['m1']);
    expect([s.liveMatch!.scoreA, s.liveMatch!.scoreB]).toEqual([1, 0]);
    const game = s.liveGame(s.liveMatch!)!;
    expect(game.number).toBe(2);
    expect(game.clock).toBe(900);
    expect(game.radiantKills).toBeLessThan(12);
    expect(at(0, 0.75).liveGame(at(0, 0.75).liveMatch!)).toBeNull();
  });
  it('computes the tables of the moment', () => {
    expect(at(2).table('A')!.rows.map((r) => [r.team.id, r.points])).toEqual([['red', 2], ['blue', 0]]);
    const later = at(9).table('grupa-a')!;
    expect(later.rows.map((r) => r.points)).toEqual([2, 2]);
    expect(later.rows.find((r) => r.team.id === 'blue')!.form).toEqual(['W', 'L']);
  });
  it('names a bracket slot only when its stage has decided it', () => {
    expect(at(5).match('final')).toMatchObject({ a: null, b: null });
    expect(at(10).match('final')).toMatchObject({ a: 'red', b: 'green' });
    expect(at(21).champion?.id).toBe('red');
    expect(at(21).phase).toBe('over');
  });
  it('counts only games already over in the dataset, the records and the model', () => {
    expect(at(0, 0.25).hasStats).toBe(false);
    expect(at(0, 0.75).dataset.games).toHaveLength(1);
    expect(recordOf(at(0, 0.75), 'kills')!.value).toBe(10);
    expect(recordOf(at(0, 2), 'kills')!.value).toBe(12);
    expect(bestOf(at(21), 'kills', 3)).toHaveLength(3);
    expect(at(9).model.games).toHaveLength(6);
  });
  it('lists teams as they sign up, and nothing else, before the draw', () => {
    const s = at(-15);
    expect(s.registrationOpen).toBe(true);
    expect(s.phase).toBe('registration');
    expect(s.teams.map((x) => x.id)).toEqual(['red', 'blue']);
    expect([s.matches, s.tables, s.units]).toEqual([[], [], []]);
    expect(s.team('gold')).toBeNull();
    expect(s.persona('player').team).toBeNull();
    expect(s.persona('captain').team).not.toBeNull();
  });
  it('shares the heavy part between two moments without an event between them', () => {
    expect(at(2).cut).toBe(at(3).cut);
    expect(at(2).cut).not.toBe(at(9).cut);
  });
});

describe('the moments of the picker', () => {
  it('follow one another and mean what they say', () => {
    const m = (s: Parameters<typeof momentOf>[1]) => momentOf(world, s);
    expect(m('registration')).toBeLessThan(m('season'));
    expect(m('season')).toBeLessThan(m('matchday'));
    expect(m('matchday')).toBeLessThan(m('playoffs'));
    expect(m('playoffs')).toBeLessThan(m('finished'));
    const matchday = seasonAt(world, m('matchday'), { state: 'matchday' });
    expect(matchday.liveGame(matchday.liveMatch!)).not.toBeNull();
    expect(seasonAt(world, m('finished'), { state: 'finished' }).champion).not.toBeNull();
    expect(seasonAt(world, m('registration'), { state: 'registration' }).registrationOpen).toBe(true);
  });
});

describe('a season whose data stops early gets an ending', () => {
  const league = buildWorld(aBundle({
    slug: 'pdl', stages: [{ id: 'groups', position: 1, kind: 'round_robin', name: 'Liga', ranking: null, bestOf: 3, settings: {} }],
    groups: [1, 2, 3].map((i) => ({ id: `d${i}`, stageId: 'groups', name: `Dywizja ${i}`, position: i, tier: i, color: null, medalUrl: null, highlights: [] })),
    teams: Array.from({ length: 12 }, (_, i) => ({ ...aBundle().teams[0], id: `t${i}`, name: `Drużyna ${i}` })), members: [],
    groupTeams: Array.from({ length: 12 }, (_, i) => ({ groupId: `d${Math.floor(i / 4) + 1}`, teamId: `t${i}`, seed: null })),
    matches: aBundle().matches.slice(0, 1).map((m) => ({ ...m, groupId: 'd1', a: 't0', b: 't1', winnerId: 't0' })),
  }));
  it('with the best of each division in a bracket, marked as invented', () => {
    const invented = league.matches.filter((m) => m.invented);
    expect(invented).toHaveLength(7);
    const division = (id: string | null) => league.teamById.get(id!)!.group!.name;
    const entered = invented.filter((m) => m.round === 1).flatMap((m) => [division(m.a), division(m.b)]);
    expect(['Dywizja 1', 'Dywizja 2', 'Dywizja 3'].map((d) => entered.filter((x) => x === d).length)).toEqual([4, 2, 2]);
    expect(seasonAt(league, Math.max(...league.events) + HOUR, { state: 'finished' }).champion).not.toBeNull();
  });
  it('is the same every time', () => {
    expect(buildWorld(league.bundle).matches.map((m) => [m.id, m.scoreA, m.scoreB, m.at])).toEqual(league.matches.map((m) => [m.id, m.scoreA, m.scoreB, m.at]));
  });
});

describe('places of a tournament', () => {
  const s = at(9);
  it('are found by readable id and by real id', () => {
    expect(s.team('zolci')?.id).toBe('gold');
    expect(canonical(s, { kind: 'team', id: 'gold' })).toEqual({ kind: 'team', id: 'zolci' });
    expect(s.match('czerwoni-vs-niebiescy')?.id).toBe('m1');
    expect(s.match('playoffs-gf')?.id).toBe('final');
    for (const p of seasonPlaces(s)) expect(exists(s, p)).toBe(true);
  });
  it('fall back to the nearest that exists', () => {
    expect(nearest(s, { kind: 'player', team: 'zolci', id: 'nobody' })).toEqual({ kind: 'team', id: 'zolci' });
    expect(nearest(s, { kind: 'match', id: 'nothing' })).toEqual({ kind: 'schedule' });
    expect(nearest(s, { kind: 'fantasy' })).toEqual({ kind: 'start' });
  });
  it('have names and neighbours', () => {
    expect(titleOf(s, { kind: 'match', id: 'm1' })).toBe('Czerwoni – Niebiescy');
    expect(titleOf(s, { kind: 'tables' })).toBe('Grupy');
    expect(titleOf(s, { kind: 'team', id: 'x' })).toBe('Nie ma takiej strony');
    expect(neighbours(s, { kind: 'group', id: 'A' })).toEqual({ prev: null, next: { kind: 'group', id: 'grupa-b' } });
  });
});

describe('stories and search', () => {
  it('say what happened, with a place each', () => {
    const list = headlines(at(9));
    expect(list.length).toBeGreaterThanOrEqual(4);
    expect(list.map((x) => x.text)).toContain('Niebiescy 2:0 Czerwoni');
    expect(headlines(at(21))[0].text).toBe('Czerwoni wygrywa turniej');
    expect(headlines(at(-15))[0].kind).toBe('registration');
    expect(notifications(at(9), at(9).persona('guest'))).toEqual([]);
    expect(notifications(at(9), at(9).persona('captain')).length).toBeGreaterThan(0);
  });
  it('finds without Polish marks', () => {
    expect(search(at(9), 'zolci')[0].items[0]).toMatchObject({ group: 'teams', title: 'Żółci' });
    expect(search(at(9), 'ŻÓŁ')[0].items[0].title).toBe('Żółci');
    expect(search(at(9), 'rezerwowych').at(-1)!.group).toBe('rules');
    expect(search(at(9), 'terminarz')[0].items[0].place).toEqual({ kind: 'schedule' });
    expect(search(at(9), 'qqqq')).toEqual([]);
  });
});

describe('slugs', () => {
  it('are plain and unique', () => {
    expect(slugify('Adaś, ile za tę Robotę?')).toBe('adas-ile-za-te-robote');
    expect(fold('Łódź')).toBe('lodz');
    expect([...uniqueSlugs(['a b', 'A-B', '???'], (x) => x, () => 'id7').values()]).toEqual(['a-b', 'a-b-2', 'id7']);
  });
});

describe('where a match stands', () => {
  it('names its group, or its playoff round without a code', () => {
    const s = at(21);
    expect(matchContext(s, s.match('m1')!)).toBe('Grupa A');
    expect(matchContext(s, s.match('final')!)).toBe('Finał');
  });
});
