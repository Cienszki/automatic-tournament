import { describe, expect, it } from 'vitest';
import { PAGES } from '@/components/stats-hub/catalog';
import { depthOf, parentOf, parsePath, pathOf, STATS_OVERVIEW_IDS, STATS_PATHS, type Place } from './places';

/** Every place of NAVIGATION.md section 3, with readable ids. */
const ALL: Place[] = [
  { kind: 'start' }, { kind: 'tables' }, { kind: 'group', id: 'grupa-a' }, { kind: 'bracket' }, { kind: 'swiss' }, { kind: 'lan' },
  { kind: 'schedule' }, { kind: 'schedule', step: 'round-2' }, { kind: 'schedule', step: 'matchday-3' }, { kind: 'schedule', step: 'round-1-matchday-3' },
  { kind: 'schedule', step: 'playoffs' }, { kind: 'schedule', step: 'playoffs-2' }, { kind: 'schedule', step: 'lan' }, { kind: 'schedule', step: '2026-06-22' },
  { kind: 'match', id: 'psy-vs-puck-it' }, { kind: 'match', id: 'psy-vs-puck-it-2' }, { kind: 'match', id: 'semifinal-1' }, { kind: 'teams' },
  { kind: 'team', id: 'psy' }, { kind: 'player', team: 'psy', id: 'doge' }, { kind: 'stats' }, { kind: 'stats-advanced' },
  ...Object.keys(STATS_PATHS).map((id): Place => ({ kind: 'stats-page', id })),
  { kind: 'prep' }, { kind: 'prep', pair: ['psy', 'sex'] }, { kind: 'pickem' }, { kind: 'fantasy' },
  { kind: 'cards' }, { kind: 'card-game' }, { kind: 'card-duel', id: 'abc123' }, { kind: 'my-team' }, { kind: 'caster' },
  { kind: 'rules' }, { kind: 'rules', section: 'kary' }, { kind: 'prizes' }, { kind: 'privacy' },
  { kind: 'account' }, { kind: 'account', tab: 'notifications' }, { kind: 'admin' },
];

describe('places', () => {
  it.each(ALL.map((p) => [pathOf(p) || '/', p] as const))('%s is read back as the same place', (path, place) => {
    expect(parsePath(path)).toEqual(place);
    expect(parsePath(`${path}?x=1`)).toEqual(place);
  });

  it('builds the addresses of NAVIGATION.md section 3', () => {
    expect(pathOf({ kind: 'start' })).toBe('');
    expect(pathOf({ kind: 'schedule', step: 'round-2' })).toBe('/schedule/round-2');
    expect(pathOf({ kind: 'match', id: 'psy-vs-puck-it' })).toBe('/matches/psy-vs-puck-it');
    expect(pathOf({ kind: 'group', id: 'grupa-a' })).toBe('/tables/grupa-a');
    expect(pathOf({ kind: 'player', team: 'psy', id: 'doge' })).toBe('/teams/psy/players/doge');
    expect(pathOf({ kind: 'stats-page', id: 'rekordy' })).toBe('/stats/records');
    expect(pathOf({ kind: 'prep', pair: ['psy', 'sex'] })).toBe('/prep/psy/sex');
    expect(pathOf({ kind: 'card-duel', id: 'x1' })).toBe('/cards/duel/x1');
    expect(pathOf({ kind: 'my-team' })).toBe('/my-team');
    expect(pathOf({ kind: 'account', tab: 'notifications' })).toBe('/account/notifications');
  });

  it('has an address for every page of the stats catalogue, and no other', () => {
    expect(Object.keys(STATS_PATHS).sort()).toEqual(PAGES.map((p) => p.id).sort());
    expect(PAGES).toHaveLength(23);
    expect([...STATS_OVERVIEW_IDS].sort()).toEqual(PAGES.filter((p) => p.group === 'main' || p.group === 'play').map((p) => p.id).sort());
  });

  it('gives every address its own place', () => {
    expect(new Set(ALL.map(pathOf)).size).toBe(ALL.length);
  });

  it('goes up to Start from every public place', () => {
    for (const place of ALL.filter((p) => p.kind !== 'admin')) {
      let p: Place | null = place;
      let steps = 0;
      while (p) { p = parentOf(p); steps++; expect(steps).toBeLessThan(6); }
    }
    expect(parentOf({ kind: 'player', team: 'psy', id: 'doge' })).toEqual({ kind: 'team', id: 'psy' });
    expect(parentOf({ kind: 'match', id: 'x' })).toEqual({ kind: 'schedule' });
    expect(parentOf({ kind: 'teams' })).toEqual({ kind: 'start' });
    expect(parentOf({ kind: 'stats-page', id: 'meta' })).toEqual({ kind: 'stats-advanced' });
    expect(parentOf({ kind: 'admin' })).toBeNull();
    expect(depthOf({ kind: 'player', team: 'psy', id: 'doge' })).toBe(3);
  });

  it('keeps Polish letters and does not trip over a broken escape', () => {
    expect(pathOf({ kind: 'rules', section: 'kary' })).toBe('/rules/kary');
    expect(parsePath('/teams/%E0%A4%A').kind).toBe('unknown');
  });

  it('calls anything else unknown: no Polish step keys, no pages for search, sign-in or editions', () => {
    for (const path of ['/teams/a/b', '/nope', '/stats/nope', '/account/a/b', '/cards/x', '/prep/a', '/tables/a/b', '/schedule/r2', '/schedule/k3',
      '/schedule/round-0', '/matches', '/matches/a.rsc', '/sign-in', '/notifications', '/editions', '/teams/a b']) {
      expect(parsePath(path).kind, path).toBe('unknown');
    }
  });
});
