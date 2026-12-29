import { describe, expect, it } from 'vitest';
import { hrefOf, isBuilt, oldHomePlace, oldHomeRedirect, pathNow } from './redirects';

const q = (query: string) => new URLSearchParams(query);

describe('old addresses of the one-page home', () => {
  // Every `?view=` key the old home page reads (HomeNavigationContext's sections and STATS_VIEW_KEYS),
  // with what it names and where it goes now. Null: it stays on the home page's section.
  const CASES: [string, unknown, string | null][] = [
    ['view=teams', { kind: 'teams' }, '/teams'],
    ['view=teams&team=2f2hIwdITgZW7UjwmGQY', { kind: 'team', id: '2f2hIwdITgZW7UjwmGQY' }, '/teams?team=2f2hIwdITgZW7UjwmGQY'],
    ['view=schedule', { kind: 'schedule' }, '/schedule'],
    ['view=start', { kind: 'start' }, null],
    ['view=groups', { kind: 'tables' }, null],
    ['view=groups&group=g1', { kind: 'group', id: 'g1' }, null],
    ['view=playoffs', { kind: 'bracket' }, null],
    ['view=stats', { kind: 'stats' }, null],
    ['view=stats&sv=rekordy', { kind: 'stats-page', id: 'rekordy' }, null],
    ['view=rankings', { kind: 'stats-page', id: 'rankingi' }, null],
    ['view=prep', { kind: 'prep' }, null],
    ['view=cards', { kind: 'cards' }, null],
    ['view=pickem', { kind: 'pickem' }, null],
    ['view=my-team', { kind: 'my-team' }, null],
  ];

  it.each(CASES)('?%s names its place and goes where that place now stands', (query, place, to) => {
    expect(oldHomePlace(q(query))).toEqual(place);
    expect(oldHomeRedirect(q(query))).toBe(to);
  });

  it('leaves the home page alone without a known view', () => {
    for (const query of ['', 'view=', 'view=nope', 'team=x', 'group=g', 'sv=rekordy']) expect(oldHomeRedirect(q(query))).toBeNull();
  });

  it('keeps noredirect=1 of an old edition and drops the rest of the query', () => {
    expect(oldHomeRedirect(q('view=schedule&noredirect=1&utm=x'))).toBe('/schedule?noredirect=1');
    expect(oldHomeRedirect(q('view=teams&team=t1&noredirect=1'))).toBe('/teams?team=t1&noredirect=1');
    expect(oldHomeRedirect(q('view=teams&sv=x&group=g'))).toBe('/teams');
  });
});

describe("where a place's address leads today", () => {
  it('opens the built places at their own address', () => {
    expect(pathNow({ kind: 'schedule' })).toBe('/schedule');
    expect(pathNow({ kind: 'teams' })).toBe('/teams');
    expect(isBuilt({ kind: 'schedule', step: 'round-2' })).toBe(false);
    expect(pathNow({ kind: 'rules' })).toBe('/rules');
    expect(pathNow({ kind: 'rules', section: 'kary' })).toBe('/rules/kary');
    expect(pathNow({ kind: 'prizes' })).toBe('/prizes');
    expect(pathNow({ kind: 'privacy' })).toBe('/privacy');
  });

  it("opens the rest on today's page for it", () => {
    expect(pathNow({ kind: 'start' })).toBe('');
    expect(pathNow({ kind: 'tables' })).toBe('?view=groups');
    expect(pathNow({ kind: 'swiss' })).toBe('?view=groups');
    expect(pathNow({ kind: 'bracket' })).toBe('?view=playoffs');
    expect(pathNow({ kind: 'group', id: 'g1' })).toBe('?view=groups&group=g1');
    expect(pathNow({ kind: 'stats' })).toBe('?view=stats');
    expect(pathNow({ kind: 'stats-page', id: 'rekordy' })).toBe('?view=stats&sv=rekordy');
    expect(pathNow({ kind: 'prep' })).toBe('?view=prep');
    expect(pathNow({ kind: 'pickem' })).toBe('?view=pickem');
    expect(pathNow({ kind: 'cards' })).toBe('?view=cards');
    expect(pathNow({ kind: 'fantasy' })).toBe('/fantasy');
    expect(pathNow({ kind: 'my-team' })).toBe('/my-team');
    expect(pathNow({ kind: 'caster' })).toBe('/caster');
    expect(pathNow({ kind: 'card-duel', id: 'd1' })).toBe('/cards/duel/d1');
    expect(pathNow({ kind: 'account', tab: 'notifications' })).toBe('/account');
    expect(pathNow({ kind: 'account' })).toBe('/account');
  });

  it('opens a step and a match in Terminarz, a team and a player in Drużyny with the team lit', () => {
    expect(pathNow({ kind: 'schedule', step: 'round-2' })).toBe('/schedule');
    expect(pathNow({ kind: 'match', id: 'm1' })).toBe('/schedule');
    expect(pathNow({ kind: 'team', id: 't1' })).toBe('/teams?team=t1');
    expect(pathNow({ kind: 'player', team: 't1', id: 'p1' })).toBe('/teams?team=t1');
  });
});

describe('a place as a link', () => {
  it("puts the tournament's own address in front, the home page's sections included", () => {
    expect(hrefOf('/pdl-s2', { kind: 'start' })).toBe('/pdl-s2');
    expect(hrefOf('/pdl-s2', { kind: 'teams' })).toBe('/pdl-s2/teams');
    expect(hrefOf('/pdl-s2', { kind: 'stats' })).toBe('/pdl-s2?view=stats');
    expect(hrefOf('/pdl-s2', { kind: 'team', id: 't1' })).toBe('/pdl-s2/teams?team=t1');
    // On the organizer's own domain (WP-26) the tournament's address is the root.
    expect(hrefOf('', { kind: 'start' })).toBe('/');
    expect(hrefOf('', { kind: 'stats' })).toBe('/?view=stats');
    expect(hrefOf('', { kind: 'schedule' })).toBe('/schedule');
  });
});
