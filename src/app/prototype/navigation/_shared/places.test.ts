import { describe, expect, it } from 'vitest';
import { PAGES } from '@/components/stats-hub/catalog';
import { ACCOUNT_TABS, BASE, depthOf, parentOf, parsePath, pathOf, sectionOf, STATS_OVERVIEW_IDS, STATS_PATHS, type Place } from './places';

const ALL: Place[] = [
  { kind: 'start' }, { kind: 'tables' }, { kind: 'group', id: 'grupa-a' }, { kind: 'bracket' }, { kind: 'swiss' }, { kind: 'lan' },
  { kind: 'schedule' }, { kind: 'schedule', unit: '2026-06-14' }, { kind: 'match', id: 'psy-vs-puck-it' }, { kind: 'teams' },
  { kind: 'team', id: 'psy' }, { kind: 'player', team: 'psy', id: 'doge' }, { kind: 'stats' }, { kind: 'stats-advanced' },
  ...Object.keys(STATS_PATHS).map((id): Place => ({ kind: 'stats-page', id })),
  { kind: 'prep' }, { kind: 'prep', pair: ['psy', 'sex'] }, { kind: 'cards' }, { kind: 'card-game' }, { kind: 'pickem' }, { kind: 'fantasy' },
  { kind: 'rules' }, { kind: 'rules', section: 'kary' }, { kind: 'prizes' }, { kind: 'privacy' },
  ...ACCOUNT_TABS.map((tab): Place => ({ kind: 'account', tab })),
  { kind: 'signin' }, { kind: 'notifications' }, { kind: 'caster' }, { kind: 'admin' }, { kind: 'editions' },
];

describe('places', () => {
  it.each(ALL.map((p) => [pathOf(p) || '/', p] as const))('%s is read back as the same place', (path, place) => {
    expect(parsePath(`${BASE}${path === '/' ? '' : path}`)).toEqual(place);
    expect(parsePath(path)).toEqual(place);
  });
  it('has an address for every page of the stats catalogue, and no other', () => {
    expect(Object.keys(STATS_PATHS).sort()).toEqual(PAGES.map((p) => p.id).sort());
    expect(PAGES).toHaveLength(23);
    expect(STATS_OVERVIEW_IDS.sort()).toEqual(PAGES.filter((p) => p.group === 'main' || p.group === 'play').map((p) => p.id).sort());
  });
  it('gives every address its own place', () => {
    expect(new Set(ALL.map(pathOf)).size).toBe(ALL.length);
  });
  it('goes up to Start from everywhere', () => {
    for (const place of ALL) {
      let p: Place | null = place;
      let steps = 0;
      while (p) { p = parentOf(p); steps++; expect(steps).toBeLessThan(6); }
    }
    expect(parentOf({ kind: 'player', team: 'psy', id: 'doge' })).toEqual({ kind: 'team', id: 'psy' });
    expect(depthOf({ kind: 'player', team: 'psy', id: 'doge' })).toBe(3);
    expect(sectionOf({ kind: 'player', team: 'psy', id: 'doge' })).toBe('teams');
  });
  it('keeps Polish letters and does not trip over a broken escape', () => {
    expect(pathOf({ kind: 'team', id: 'żółw' })).toBe('/teams/%C5%BC%C3%B3%C5%82w');
    expect(parsePath('/teams/%C5%BC%C3%B3%C5%82w')).toEqual({ kind: 'team', id: 'żółw' });
    expect(parsePath('/teams/%E0%A4%A')).toEqual({ kind: 'team', id: '%E0%A4%A' });
  });
  it('calls anything else unknown', () => {
    for (const path of ['/teams/a/b', '/nope', '/stats/nope', '/account/nope', '/cards/x', '/prep/a', '/tables/a/b']) expect(parsePath(path).kind).toBe('unknown');
  });
});
