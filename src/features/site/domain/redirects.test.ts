import { describe, expect, it } from 'vitest';
import { hrefOf, isBuilt, oldHomePlace, oldHomeRedirect, oldIdRedirect, pathNow } from './redirects';

const q = (query: string) => new URLSearchParams(query);

describe('old addresses of the one-page home', () => {
  // Every `?view=` key the one-page home read (its sections and the views inside its stats), with what
  // it names and where it goes.
  const CASES: [string, unknown, string][] = [
    ['view=teams', { kind: 'teams' }, '/teams'],
    ['view=teams&team=2f2hIwdITgZW7UjwmGQY', { kind: 'team', id: '2f2hIwdITgZW7UjwmGQY' }, '/team/2f2hIwdITgZW7UjwmGQY'],
    ['view=team', { kind: 'teams' }, '/teams'],
    ['view=team&team=t1', { kind: 'team', id: 't1' }, '/team/t1'],
    ['view=teams&team=a%2Fb', { kind: 'teams' }, '/teams'],
    ['view=schedule', { kind: 'schedule' }, '/schedule'],
    ['view=start', { kind: 'start' }, ''],
    ['view=groups', { kind: 'tables' }, '/tables'],
    // By the old address of a group's id, which knows its name.
    ['view=groups&group=g1', { kind: 'group', id: 'g1' }, '/divisions/g1'],
    // By the old address, which knows whether the tournament has a bracket or a LAN.
    ['view=playoffs', { kind: 'bracket' }, '/playoffs'],
    ['view=stats', { kind: 'stats' }, '/stats'],
    ['view=stats&sv=rekordy', { kind: 'stats-page', id: 'rekordy' }, '/stats/records'],
    ['view=stats&sv=konstelacja', { kind: 'stats-page', id: 'konstelacja' }, '/stats/matchups'],
    ['view=stats&sv=przygotowanie', { kind: 'prep' }, '/prep'],
    // Gone for good, and a view that never was.
    ['view=stats&sv=zaawansowane', { kind: 'stats' }, '/stats'],
    ['view=stats&sv=wyscig', { kind: 'stats' }, '/stats'],
    ['view=stats&sv=toString', { kind: 'stats' }, '/stats'],
    ['view=rankings', { kind: 'stats-page', id: 'rankingi' }, '/stats/rankings'],
    ['view=prep', { kind: 'prep' }, '/prep'],
    ['view=cards', { kind: 'cards' }, '/cards'],
    ['view=pickem', { kind: 'pickem' }, '/pickem'],
    ['view=my-team', { kind: 'my-team' }, '/my-team'],
  ];

  it.each(CASES)('?%s names its place and goes where that place now stands', (query, place, to) => {
    expect(oldHomePlace(q(query))).toEqual(place);
    expect(oldHomeRedirect(q(query))).toBe(to);
  });

  it('leaves Start alone without a known view', () => {
    for (const query of ['', 'view=', 'view=nope', 'team=x', 'group=g', 'sv=rekordy']) expect(oldHomeRedirect(q(query))).toBeNull();
  });

  it('keeps noredirect=1 of an old edition and drops the rest of the query', () => {
    expect(oldHomeRedirect(q('view=schedule&noredirect=1&utm=x'))).toBe('/schedule?noredirect=1');
    expect(oldHomeRedirect(q('view=teams&team=t1&noredirect=1'))).toBe('/team/t1?noredirect=1');
    expect(oldHomeRedirect(q('view=teams&sv=x&group=g'))).toBe('/teams');
    expect(oldHomeRedirect(q('view=start&noredirect=1'))).toBe('?noredirect=1');
  });
});

describe("Drużyny's old addresses", () => {
  const ID = '2f2hIwdITgZW7UjwmGQY';

  it('with a team lit go to the team, and stay without one', () => {
    expect(oldIdRedirect('/teams', q('team=2f2hIwd&utm=x'))).toBe('/team/2f2hIwd');
    expect(oldIdRedirect('/teams', q('team=t1&noredirect=1'))).toBe('/team/t1?noredirect=1');
    for (const query of ['', 'team=', 'team=a/b', 'team=../x']) expect(oldIdRedirect('/teams', q(query))).toBeNull();
  });

  it('with an id go to the page that knows its name; a readable name stays, however long', () => {
    expect(oldIdRedirect(`/teams/${ID}`, q('utm=x'))).toBe(`/team/${ID}`);
    expect(oldIdRedirect(`/teams/${ID}/players/76561198001236924`, q('noredirect=1'))).toBe(`/team/${ID}/76561198001236924?noredirect=1`);
    expect(oldIdRedirect(`/teams/psy/players/${ID}`, q(''))).toBe(`/team/psy/${ID}`);
    expect(oldIdRedirect(`/matches/${ID}`, q('utm=x'))).toBe(`/match/${ID}`);
    expect(oldIdRedirect(`/matches/${ID}`, q('noredirect=1'))).toBe(`/match/${ID}?noredirect=1`);
    for (const path of ['/teams/psy', '/teams/psy/players/doge', '/teams/najlepszadruzynaliga', `/teams/${ID}/standins`, `/teams/${ID}x`, '/matches/psy-vs-puck-it', '/matches/ub-r1-p3', `/matches/${ID}/x`]) expect(oldIdRedirect(path, q('team=x')), path).toBeNull();
  });
});

describe("where a place's address leads today", () => {
  it('opens the built places at their own address', () => {
    expect(pathNow({ kind: 'schedule' })).toBe('/schedule');
    expect(pathNow({ kind: 'teams' })).toBe('/teams');
    expect(pathNow({ kind: 'stats' })).toBe('/stats');
    expect(pathNow({ kind: 'stats-page', id: 'rekordy' })).toBe('/stats/records');
    expect(pathNow({ kind: 'prep', pair: ['psy', 'sex'] })).toBe('/prep/psy/sex');
    expect(pathNow({ kind: 'rules' })).toBe('/rules');
    expect(pathNow({ kind: 'rules', section: 'kary' })).toBe('/rules/kary');
    expect(pathNow({ kind: 'prizes' })).toBe('/prizes');
    expect(pathNow({ kind: 'privacy' })).toBe('/privacy');
    expect(pathNow({ kind: 'team', id: 'psy' })).toBe('/teams/psy');
    expect(pathNow({ kind: 'player', team: 'psy', id: 'doge' })).toBe('/teams/psy/players/doge');
    expect(pathNow({ kind: 'schedule', step: 'round-2' })).toBe('/schedule/round-2');
    expect(pathNow({ kind: 'match', id: 'statek-vs-bociarnia' })).toBe('/matches/statek-vs-bociarnia');
    for (const kind of ['tables', 'swiss', 'bracket', 'lan'] as const) expect(pathNow({ kind })).toBe(`/${kind}`);
    expect(pathNow({ kind: 'group', id: 'elite' })).toBe('/tables/elite');
  });

  it("opens the rest on today's page for it", () => {
    expect(pathNow({ kind: 'start' })).toBe('');
    expect(pathNow({ kind: 'pickem' })).toBe('/pickem');
    expect(pathNow({ kind: 'cards' })).toBe('/cards');
    expect(pathNow({ kind: 'card-game' })).toBe('/cards');
    expect(pathNow({ kind: 'fantasy' })).toBe('/fantasy');
    expect(pathNow({ kind: 'my-team' })).toBe('/my-team');
    expect(pathNow({ kind: 'caster' })).toBe('/caster');
    expect(pathNow({ kind: 'card-duel', id: 'd1' })).toBe('/cards/duel/d1');
    expect(pathNow({ kind: 'account', tab: 'notifications' })).toBe('/account');
    expect(pathNow({ kind: 'account' })).toBe('/account');
  });
});

describe('a place as a link', () => {
  it("puts the tournament's own address in front", () => {
    expect(hrefOf('/pdl-s2', { kind: 'start' })).toBe('/pdl-s2');
    expect(hrefOf('/pdl-s2', { kind: 'teams' })).toBe('/pdl-s2/teams');
    expect(hrefOf('/pdl-s2', { kind: 'pickem' })).toBe('/pdl-s2/pickem');
    expect(hrefOf('/pdl-s2', { kind: 'team', id: 't1' })).toBe('/pdl-s2/teams/t1');
    // On the organizer's own domain (WP-26) the tournament's address is the root.
    expect(hrefOf('', { kind: 'start' })).toBe('/');
    expect(hrefOf('', { kind: 'pickem' })).toBe('/pickem');
    expect(hrefOf('', { kind: 'schedule' })).toBe('/schedule');
  });
});
