// v9 Klasyka, without React: the places and where each opens, what each second row is made of,
// the stats categories, and which places are drawn as a sheet, a panel or a page.

import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { pathOf, type Place } from '../../_shared/places';
import { tablesName } from '../../_shared/season/search';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey } from '../../_shared/season/time';
import { t } from '../../_shared/text';

/** Every place of the frame, in the order the words stand; a visitor sees the ones `shownWords` gives. */
export const WORDS = ['start', 'schedule', 'tables', 'teams', 'stats', 'pickem', 'fantasy', 'cards', 'myteam', 'caster'] as const;
export type Word = (typeof WORDS)[number];

/** Moja drużyna's own address. */
export const MY_TEAM: Place = { kind: 'account', tab: 'team' };

/**
 * The words a visitor sees, in order. Start is a word only when the organizer has no inline logo
 * (the logo is the way to Start); Pick'em, Fantasy and Gra karciana when they are on; Moja drużyna for a member;
 * the caster's corner for a caster (WP-80), last, so no other word moves.
 */
export function shownWords(season: Season, options: { logo: boolean; team: boolean; caster?: boolean }): Word[] {
  return WORDS.filter((w) => (w === 'start' ? !options.logo : w === 'cards' || w === 'pickem' || w === 'fantasy' ? season.has[w] : w === 'myteam' ? options.team : w === 'caster' ? !!options.caster : true));
}

/** The word a place lives under; null for the places beside them (rules, profile…). */
export function wordOf(place: Place): Word | null {
  switch (place.kind) {
    case 'start': return 'start';
    case 'schedule': case 'match': return 'schedule';
    case 'tables': case 'group': case 'bracket': case 'swiss': case 'lan': return 'tables';
    case 'teams': case 'team': case 'player': return 'teams';
    case 'stats': case 'stats-advanced': case 'stats-page': case 'prep': return 'stats';
    case 'pickem': case 'fantasy': return place.kind;
    case 'cards': case 'card-game': return 'cards';
    case 'caster': return 'caster';
    case 'account': return place.tab === 'team' || place.tab === 'roster' || place.tab === 'availability' || place.tab === 'matches' ? 'myteam' : null;
    default: return null;
  }
}

/** Where a word opens now: the words never change, their doors do. */
export function wordPlace(season: Season, word: Word): Place {
  switch (word) {
    case 'start': return { kind: 'start' };
    case 'schedule': return { kind: 'schedule' };
    case 'teams': return { kind: 'teams' };
    case 'stats': return { kind: 'stats' };
    case 'pickem': case 'fantasy': case 'cards': return { kind: word };
    case 'myteam': return MY_TEAM;
    case 'caster': return { kind: 'caster' };
    case 'tables': {
      const late = season.phase === 'bracket' || season.phase === 'over';
      if (season.has.lan) return late && season.lan ? { kind: 'lan' } : { kind: 'swiss' };
      if (season.has.bracket && late && season.bracket.length) return { kind: 'bracket' };
      return { kind: 'tables' };
    }
  }
}

export interface RowItem { place: Place; label: string; sub?: string; color?: string | null }

/** Tabela's row: the whole table, each group or division, the bracket; the LAN qualifier's three views. */
export function tableItems(season: Season): RowItem[] {
  if (season.has.lan) return [{ place: { kind: 'swiss' }, label: t('places.swiss') }, { place: { kind: 'tables' }, label: t('places.table') }, { place: { kind: 'lan' }, label: t('places.lan') }];
  if (!season.drawn) return [];
  const groups = season.tables.length > 1 ? season.tables.map(({ group }) => ({ place: group.place, label: group.name, color: group.color })) : [];
  return [
    { place: { kind: 'tables' }, label: season.tables.length > 1 ? tablesName(season) : t('places.table') },
    ...groups,
    ...(season.has.bracket ? [{ place: { kind: 'bracket' } as Place, label: t('places.bracket') }] : []),
  ];
}

// -- Statistics --------------------------------------------------------------------------------

/**
 * Statystyki's categories: the first row of its folder tabs, each category's pages the second
 * (WP-80). Every category has at least two pages, so the second row never comes and goes: the match
 * preparation, a page of its own until WP-80, is the last page of Drużyny.
 */
export const CATEGORY_IDS = ['overview', 'records', 'players', 'teams', 'heroes', 'play'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];
export interface CategoryPage { place: Place; title: string; blurb: string }
export interface Category { id: CategoryId; label: string; pages: CategoryPage[] }

const PAGE_IDS: Record<CategoryId, string[]> = {
  overview: ['rankingi', 'liderzy', 'druzyna-tygodnia', 'osiagniecia'],
  records: ['rekordy', 'kronika', 'historie', 'laboratorium'],
  players: ['dossier', 'gielda', 'tiery', 'blizniacy', 'wyscig'],
  teams: ['elo', 'odciski', 'kolekcja'],
  heroes: ['bohaterowie', 'draft', 'meta', 'konstelacja'],
  play: ['dotadle', 'kto-to', 'wyzej-nizej'],
};

const statsPage = (season: Season, id: string): CategoryPage => {
  const p = PAGE_BY_ID.get(id)!;
  return { place: { kind: 'stats-page', id }, title: pageTitle(p, season.format), blurb: p.blurb };
};

/** Statystyki's categories, each with its pages; Zagraj has the games that are switched on. */
export function categories(season: Season, text: (key: string) => string): Category[] {
  return CATEGORY_IDS.map((id): Category => {
    const label = text(`stats.categories.${id}`);
    const pages = PAGE_IDS[id].map((x) => statsPage(season, x));
    if (id === 'overview') {
      return { id, label, pages: [{ place: { kind: 'stats' }, title: text('stats.season'), blurb: '' }, ...pages, { place: { kind: 'stats-advanced' }, title: text('stats.advanced'), blurb: '' }] };
    }
    if (id === 'play') {
      // The card game has its own place in the frame.
      const games: CategoryPage[] = [
        ...(season.has.pickem ? [{ place: { kind: 'pickem' } as Place, title: t('places.pickem'), blurb: '' }] : []),
        ...(season.has.fantasy ? [{ place: { kind: 'fantasy' } as Place, title: t('places.fantasy'), blurb: '' }] : []),
      ];
      return { id, label, pages: [...games, ...pages] };
    }
    if (id === 'teams') return { id, label, pages: [...pages, { place: { kind: 'prep' }, title: t('places.prep'), blurb: '' }] };
    return { id, label, pages };
  });
}

export function categoryOf(place: Place): CategoryId | null {
  switch (place.kind) {
    case 'stats': case 'stats-advanced': return 'overview';
    case 'prep': return 'teams';
    case 'pickem': case 'fantasy': return 'play';
    case 'stats-page': return (Object.keys(PAGE_IDS) as (keyof typeof PAGE_IDS)[]).find((k) => PAGE_IDS[k].includes(place.id)) ?? null;
    default: return null;
  }
}

/** Every stats place in the order of the categories: what ← and → walk through. */
export function statsOrder(cats: readonly Category[]): Place[] {
  return cats.flatMap((c) => c.pages.map((p) => p.place));
}

// -- Depth -------------------------------------------------------------------------------------

/** A match is drawn as a sheet over the page it was opened from. */
export const isSheet = (place: Place): boolean => place.kind === 'match';

/**
 * Screens that fit themselves to a height (the live stats pages, the Swiss chart, brackets) get the
 * window's height; every other page flows and the window scrolls.
 */
export function isBoxed(place: Place, season: Season): boolean {
  switch (place.kind) {
    case 'swiss': case 'bracket': case 'lan': return season.drawn;
    // The overview fits the window by itself (overview.css) and scrolls on a phone or a low one.
    case 'stats': return false;
    case 'stats-advanced': return season.hasStats;
    case 'stats-page': return season.hasStats && place.id !== 'rankingi';
    default: return false;
  }
}

/** The page under a match opened by a shared link: its day or round in Terminarz. */
export function scheduleOf(season: Season, m: SeasonMatch | null): Place {
  if (m?.at && season.format === 'mmr-limited') return { kind: 'schedule', unit: dayKey(m.at, season.zone) };
  const unit = m ? season.unitOf(m) : null;
  return unit ? unit.place : { kind: 'schedule' };
}

export const same = (a: Place | null | undefined, b: Place | null | undefined): boolean => !!a && !!b && pathOf(a) === pathOf(b);
