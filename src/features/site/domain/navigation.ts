// The navigation model, as data (NAVIGATION.md sections 2, 3 and 5): which words a visitor sees in
// the rail and in the phone's sheet, in which order, where each opens now and under which word every
// place lives. Pure; the frame's components only draw it. Ported from the prototype's
// `v9-klasyka/model.ts` and `navigation.tsx`, with Pick'em and Fantasy as places of their own
// (owner, 2026-12-21) and the caster's corner after Moja drużyna.

import type { Place } from './places';

/**
 * Every word of the rail, in the order they stand. The ones some visitors never see (Pick'em,
 * Fantasy, Gra karciana, Moja drużyna, Kącik castera) come after Statystyki, so no word that every
 * visitor sees ever moves.
 */
export const WORDS = ['start', 'schedule', 'tables', 'teams', 'stats', 'pickem', 'fantasy', 'cards', 'myteam', 'caster'] as const;
export type Word = (typeof WORDS)[number];

/** What the organizer switched on (`tournaments.features`). Off leaves no trace. */
export interface SiteFeatures {
  pickem: boolean;
  fantasy: boolean;
  cards: boolean;
}

/** Who is looking, as far as the rail cares; known only after the page is shown. */
export interface Visitor {
  /** The visitor's team in this tournament (captain or on its roster), with its name in addresses and the team it plays next. */
  team: { id: string; slug: string; rival?: string | null; captain?: boolean } | null;
  /** A caster of this tournament. */
  caster: boolean;
  /** A captain's task is open (WP-17 brings the tasks; false until then). */
  task: boolean;
}

export const GUEST: Visitor = { team: null, caster: false, task: false };

/** Where Tabela opens in this season's phase. */
export type TablesDoor = 'tables' | 'bracket' | 'swiss' | 'lan';

export interface NavigationInput {
  features: SiteFeatures;
  /** The organizer has an inline logo: the logo is the way to Start, and `0` its key. */
  inlineLogo: boolean;
  /** Where Tabela opens now; anything but the tables themselves is a bracket, and is called Drabinka. */
  tables: TablesDoor;
  visitor: Visitor;
}

/**
 * The words a visitor sees, in order. Start is a word only when the organizer has no inline logo
 * (the rail draws Start as the logo either way; the phone lists it always: `phonePlaces`).
 */
export function shownWords({ features, inlineLogo, visitor }: Omit<NavigationInput, 'tables'>): Word[] {
  return WORDS.filter((w) => {
    switch (w) {
      case 'start': return !inlineLogo;
      case 'pickem': return features.pickem;
      case 'fantasy': return features.fantasy;
      case 'cards': return features.cards;
      case 'myteam': return visitor.team !== null;
      case 'caster': return visitor.caster;
      default: return true;
    }
  });
}

/** The word a place lives under; null for the places beside them (rules, privacy, account…). */
export function wordOf(place: Place): Word | null {
  switch (place.kind) {
    case 'start': return 'start';
    case 'schedule': case 'match': return 'schedule';
    case 'tables': case 'group': case 'bracket': case 'swiss': case 'lan': return 'tables';
    case 'teams': case 'team': case 'player': return 'teams';
    case 'stats': case 'stats-advanced': case 'stats-page': case 'prep': return 'stats';
    case 'pickem': return 'pickem';
    case 'fantasy': return 'fantasy';
    case 'cards': case 'card-game': case 'card-duel': return 'cards';
    case 'my-team': return 'myteam';
    case 'caster': return 'caster';
    default: return null;
  }
}

/** The pages beside the words that the phone's bar names. */
export type PageName = 'rules' | 'prizes' | 'privacy';
export const pageName = (place: Place): PageName | null => (place.kind === 'rules' || place.kind === 'prizes' || place.kind === 'privacy' ? place.kind : null);

/** Where a word opens now (NAVIGATION.md section 3). */
export function wordPlace(word: Word, input: Pick<NavigationInput, 'tables' | 'visitor'>): Place {
  switch (word) {
    case 'start': return { kind: 'start' };
    case 'schedule': return { kind: 'schedule' };
    case 'tables': return { kind: input.tables };
    // A member's Drużyny opens their next rival, else their own team.
    case 'teams': return input.visitor.team ? { kind: 'team', id: input.visitor.team.rival ?? input.visitor.team.slug } : { kind: 'teams' };
    case 'stats': return { kind: 'stats' };
    case 'pickem': return { kind: 'pickem' };
    case 'fantasy': return { kind: 'fantasy' };
    case 'cards': return { kind: 'cards' };
    case 'myteam': return { kind: 'my-team' };
    case 'caster': return { kind: 'caster' };
  }
}

export interface NavEntry {
  id: Word;
  /** What it is called (`site.words.<name>`): its own word, but Drabinka where Tabela opens a bracket (a Swiss, the playoffs, a LAN). */
  name: Word | 'bracket';
  place: Place;
  current: boolean;
  /** Something waits here (a captain's open task). */
  dot: boolean;
  /** Its key on the keyboard ("1"…). */
  key: string;
}

export interface NavigationModel {
  /** The words in order (Start among them only without an inline logo). */
  places: NavEntry[];
  /** The word of the page under everything; a match's sheet does not change it. */
  current: Word | null;
  home: { place: Place; current: boolean; key: string };
}

/** The model for the page at `here`. */
export function navigationModel(here: Place, input: NavigationInput): NavigationModel {
  const current = wordOf(here);
  const places = shownWords(input).map((id, i): NavEntry => ({
    id, name: id === 'tables' && input.tables !== 'tables' ? 'bracket' : id, place: wordPlace(id, input), current: id === current, key: String(i + 1), dot: id === 'myteam' && input.visitor.task,
  }));
  return { places, current, home: { place: { kind: 'start' }, current: current === 'start', key: input.inlineLogo ? '0' : '1' } };
}

/** The rail's places: the logo is always Start, so never the word "Start" as well. */
export const railPlaces = (model: NavigationModel): NavEntry[] => model.places.filter((p) => p.id !== 'start');

/** The phone's places: the rail's, in its order, after Start, which is always one (the logo stands only in the sheet). */
export const phonePlaces = (model: NavigationModel): NavEntry[] => [{ ...model.home, id: 'start', name: 'start', dot: false }, ...railPlaces(model)];

// -- Statystyki ---------------------------------------------------------------------------------

/**
 * Statystyki's categories, the first row of its folder tabs; each category's pages are the second
 * (WP-09f draws them with their titles). Every category has at least two pages, so the second row
 * never comes and goes. Przegląd also has the season page and Zaawansowane; Drużyny ends with
 * Przygotowanie do meczu; Zagraj may list Pick'em and Fantasy as links to their own places.
 */
export const CATEGORY_IDS = ['overview', 'records', 'players', 'teams', 'heroes', 'play'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORY_PAGES: Readonly<Record<CategoryId, readonly string[]>> = {
  overview: ['rankingi', 'liderzy', 'druzyna-tygodnia', 'osiagniecia'],
  records: ['rekordy', 'kronika', 'historie', 'laboratorium'],
  players: ['dossier', 'gielda', 'tiery', 'blizniacy', 'wyscig'],
  teams: ['elo', 'odciski', 'kolekcja'],
  heroes: ['bohaterowie', 'draft', 'meta', 'konstelacja'],
  play: ['dotadle', 'kto-to', 'wyzej-nizej'],
};

/** Each category's places in order: what its second row of tabs shows and ← and → walk through. */
export function categoryPlaces(id: CategoryId): Place[] {
  const pages = CATEGORY_PAGES[id].map((page): Place => ({ kind: 'stats-page', id: page }));
  if (id === 'overview') return [{ kind: 'stats' }, ...pages, { kind: 'stats-advanced' }];
  if (id === 'teams') return [...pages, { kind: 'prep' }];
  return pages;
}

export function categoryOf(place: Place): CategoryId | null {
  switch (place.kind) {
    case 'stats': case 'stats-advanced': return 'overview';
    case 'prep': return 'teams';
    case 'stats-page': return CATEGORY_IDS.find((k) => CATEGORY_PAGES[k].includes(place.id)) ?? null;
    default: return null;
  }
}

/** Every stats place in the order of the categories. */
export const statsOrder = (): Place[] => CATEGORY_IDS.flatMap(categoryPlaces);
