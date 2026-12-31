import { describe, expect, it } from 'vitest';
import { STATS_PAGES as PAGES } from '@/features/stats';
import {
  CATEGORY_IDS, CATEGORY_PAGES, categoryOf, GUEST, navigationModel, pageName, phonePlaces, railPlaces, shownWords, statsOrder, wordOf, wordPlace,
  type NavigationInput, type SiteFeatures,
} from './navigation';
import type { Place } from './places';

const OFF: SiteFeatures = { pickem: false, fantasy: false, cards: false };
const ON: SiteFeatures = { pickem: true, fantasy: true, cards: true };
const input = (over: Partial<NavigationInput> = {}): NavigationInput => ({ features: OFF, inlineLogo: true, tables: 'tables', visitor: GUEST, ...over });

describe('the words a visitor sees', () => {
  it('shows the five places everyone sees, in the fixed order', () => {
    expect(shownWords(input())).toEqual(['schedule', 'tables', 'teams', 'stats']);
    expect(shownWords(input({ inlineLogo: false }))).toEqual(['start', 'schedule', 'tables', 'teams', 'stats']);
  });

  it.each([
    ['pickem', { ...OFF, pickem: true }], ['fantasy', { ...OFF, fantasy: true }], ['cards', { ...OFF, cards: true }],
  ] as const)('shows %s only when the organizer switched it on', (word, features) => {
    expect(shownWords(input())).not.toContain(word);
    expect(shownWords(input({ features }))).toContain(word);
  });

  it('shows Moja drużyna to a member of a team and Kącik castera to a caster, and to nobody else', () => {
    expect(shownWords(input({ features: ON }))).toEqual(['schedule', 'tables', 'teams', 'stats', 'pickem', 'fantasy', 'cards']);
    expect(shownWords(input({ visitor: { team: { id: 't1', slug: 't1' }, caster: false, task: false } }))).toContain('myteam');
    expect(shownWords(input({ visitor: { team: null, caster: true, task: false } }))).toEqual(['schedule', 'tables', 'teams', 'stats', 'caster']);
    expect(shownWords(input({ features: ON, visitor: { team: { id: 't', slug: 't' }, caster: true, task: false } })))
      .toEqual(['schedule', 'tables', 'teams', 'stats', 'pickem', 'fantasy', 'cards', 'myteam', 'caster']);
  });

  it('never moves a word that every visitor sees', () => {
    const everyone = shownWords(input());
    const most = shownWords(input({ features: ON, visitor: { team: { id: 't', slug: 't' }, caster: true, task: true } }));
    expect(most.slice(0, everyone.length)).toEqual(everyone);
  });
});

describe('where each word opens', () => {
  it('opens Tabela by the season (tables, the bracket, the Swiss view, the LAN view)', () => {
    for (const tables of ['tables', 'bracket', 'swiss', 'lan'] as const) expect(wordPlace('tables', input({ tables }))).toEqual({ kind: tables });
  });

  it('calls Tabela Drabinka wherever it opens a bracket (a Swiss, the playoffs, a LAN), at the same place and key', () => {
    const tables = (door: NavigationInput['tables']) => navigationModel({ kind: 'bracket' }, input({ tables: door })).places.map((p) => [p.id, p.name, p.key, p.current])[1];
    expect(tables('tables')).toEqual(['tables', 'tables', '2', true]);
    for (const door of ['swiss', 'bracket', 'lan'] as const) expect(tables(door)).toEqual(['tables', 'bracket', '2', true]);
  });

  it('names the pages beside the words, and nothing else', () => {
    expect([{ kind: 'rules', section: 'kary' }, { kind: 'prizes' }, { kind: 'privacy' }, { kind: 'schedule' }, { kind: 'unknown', path: 'x' }].map((p) => pageName(p as Place)))
      .toEqual(['rules', 'prizes', 'privacy', null, null]);
  });

  it("opens a member's next rival from Drużyny, else their own team", () => {
    expect(wordPlace('teams', input())).toEqual({ kind: 'teams' });
    expect(wordPlace('teams', input({ visitor: { team: { id: 'psy', slug: 'psy' }, caster: false, task: false } }))).toEqual({ kind: 'team', id: 'psy' });
    expect(wordPlace('teams', input({ visitor: { team: { id: 'psy', slug: 'psy', rival: 'koty' }, caster: false, task: false } }))).toEqual({ kind: 'team', id: 'koty' });
  });

  it('marks the word a place lives under, a match under Terminarz and a player under Drużyny', () => {
    const cases: [Place, ReturnType<typeof wordOf>][] = [
      [{ kind: 'match', id: 'x' }, 'schedule'], [{ kind: 'player', team: 'a', id: 'b' }, 'teams'], [{ kind: 'bracket' }, 'tables'],
      [{ kind: 'prep' }, 'stats'], [{ kind: 'pickem' }, 'pickem'], [{ kind: 'fantasy' }, 'fantasy'], [{ kind: 'card-duel', id: 'd' }, 'cards'],
      [{ kind: 'my-team' }, 'myteam'], [{ kind: 'caster' }, 'caster'], [{ kind: 'rules' }, null], [{ kind: 'account' }, null],
    ];
    for (const [place, word] of cases) expect(wordOf(place)).toBe(word);
  });
});

describe('the model', () => {
  it('gives keys 1 to n in the rail order, and 0 to Start when the logo is the way there', () => {
    const model = navigationModel({ kind: 'teams' }, input());
    expect(model.places.map((p) => [p.id, p.key])).toEqual([['schedule', '1'], ['tables', '2'], ['teams', '3'], ['stats', '4']]);
    expect(model.home.key).toBe('0');
    const noLogo = navigationModel({ kind: 'teams' }, input({ inlineLogo: false }));
    expect(noLogo.home.key).toBe('1');
    expect(noLogo.places[0]).toMatchObject({ id: 'start', key: '1' });
    expect(railPlaces(noLogo).map((p) => p.id)).toEqual(['schedule', 'tables', 'teams', 'stats']);
  });

  it('gives the phone Start and the rail’s places, with an inline logo or without', () => {
    const expected = ['start', 'schedule', 'tables', 'teams', 'stats'];
    for (const inlineLogo of [true, false]) {
      const phone = phonePlaces(navigationModel({ kind: 'start' }, input({ inlineLogo })));
      expect(phone.map((p) => p.id)).toEqual(expected);
      expect(phone.filter((p) => p.current).map((p) => p.id)).toEqual(['start']);
    }
  });

  it('marks the current word, Start included', () => {
    expect(navigationModel({ kind: 'match', id: 'm' }, input()).places.find((p) => p.current)?.id).toBe('schedule');
    expect(navigationModel({ kind: 'start' }, input()).home.current).toBe(true);
    expect(navigationModel({ kind: 'rules' }, input()).places.some((p) => p.current)).toBe(false);
  });

  it("puts the dot on Moja drużyna while a captain's task is open", () => {
    const visitor = { team: { id: 't', slug: 't' }, caster: false, task: true };
    expect(navigationModel({ kind: 'teams' }, input({ visitor })).places.find((p) => p.id === 'myteam')?.dot).toBe(true);
    expect(navigationModel({ kind: 'teams' }, input({ visitor: { ...visitor, task: false } })).places.some((p) => p.dot)).toBe(false);
  });
});

describe('Statystyki', () => {
  it('puts every page of the stats catalogue in exactly one category, each with at least two places', () => {
    const listed = CATEGORY_IDS.flatMap((id) => CATEGORY_PAGES[id]);
    expect([...listed].sort()).toEqual(PAGES.map((p) => p.id).sort());
    expect(new Set(listed).size).toBe(listed.length);
    for (const id of CATEGORY_IDS) expect(statsOrder().filter((p) => categoryOf(p) === id).length).toBeGreaterThanOrEqual(2);
  });

  it('opens Przegląd with the season page, and leaves Przygotowanie do meczu out of its tabs', () => {
    expect(statsOrder()[0]).toEqual({ kind: 'stats' });
    expect(categoryOf({ kind: 'prep' })).toBeNull();
    expect(statsOrder().some((p) => p.kind === 'prep')).toBe(false);
    expect(categoryOf({ kind: 'stats-page', id: 'meta' })).toBe('heroes');
  });
});
