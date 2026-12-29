// What a place means in this tournament at this moment: does it exist, what is it called, what
// stands before and after it.

import { PAGE_BY_ID, PAGES, pageTitle } from '@/components/stats-hub/catalog';
import { pathOf, parentOf, STATS_OVERVIEW_IDS, type Place } from '../places';
import { t } from '../text';
import { teamsInOrder } from './order';
import { ruleSlug, tablesName } from './search';
import type { Season, SeasonMatch } from './season';

const ruleSection = (season: Season, id: string) => season.world.bundle.rules.find((s) => ruleSlug(s.title) === id || s.id === id);

/** Whether there is such a place; `<PlaceScreen>` shows the not-found screen otherwise. */
export function exists(season: Season, place: Place): boolean {
  switch (place.kind) {
    case 'unknown': return false;
    case 'group': return season.table(place.id) !== null;
    case 'bracket': return season.has.bracket;
    case 'swiss': case 'lan': return season.has.lan;
    case 'schedule': return !place.unit || season.unit(place.unit) !== null;
    case 'match': return season.match(place.id) !== null;
    case 'team': return season.team(place.id) !== null;
    case 'player': return season.player(place.team, place.id) !== null;
    case 'stats-page': return PAGE_BY_ID.has(place.id);
    case 'prep': return !place.pair || place.pair.every((x) => season.team(x));
    case 'pickem': return season.has.pickem;
    case 'fantasy': return season.has.fantasy;
    case 'prizes': return season.has.prizes;
    case 'rules': return !place.section || !!ruleSection(season, place.section);
    default: return true;
  }
}

/** The place, or the nearest one above it that exists here. */
export function nearest(season: Season, place: Place): Place {
  let p: Place | null = place;
  while (p && !exists(season, p)) p = parentOf(p);
  return p ?? { kind: 'start' };
}

export function titleOf(season: Season, place: Place): string {
  if (!exists(season, place)) return t('places.notFound');
  switch (place.kind) {
    case 'start': return season.world.bundle.config.name;
    case 'tables': return tablesName(season);
    case 'group': return season.table(place.id)!.group.name;
    case 'schedule': return place.unit ? season.unit(place.unit)!.label : t('places.schedule');
    case 'match': {
      const m = season.match(place.id)!;
      return `${season.team(m.a)?.name ?? t('common.tbd')} – ${season.team(m.b)?.name ?? t('common.tbd')}`;
    }
    case 'team': return season.team(place.id)!.name;
    case 'player': return season.player(place.team, place.id)!.name;
    case 'stats-page': return pageTitle(PAGE_BY_ID.get(place.id)!, season.format);
    case 'stats-advanced': return t('places.statsAdvanced');
    case 'card-game': return t('places.cards');
    case 'rules': return place.section ? ruleSection(season, place.section)!.title : t('places.rules');
    case 'account': return t(`account.tabs.${place.tab}`);
    case 'unknown': return t('places.notFound');
    default: return t(`places.${place.kind}`);
  }
}

/**
 * Every match of the tournament in the order it is played, across days and rounds: by the time people
 * see, then (the same hour) by its place on Terminarz; the undated ones last, in Terminarz's order.
 */
export function matchesInOrder(season: Season): SeasonMatch[] {
  const onPage = new Map([...season.units.flatMap((u) => u.matches), ...season.matches].map((m, i) => [m.id, i] as const).reverse());
  return season.matches.filter((m) => m.status !== 'bye').sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || onPage.get(a.id)! - onPage.get(b.id)!);
}

/** The places beside this one, in order: teams as their selector has them, players of a team, every match by its time, stats pages of a group, groups, rounds. */
export function siblingsOf(season: Season, place: Place): Place[] {
  const lanViews: Place[] = [{ kind: 'swiss' }, { kind: 'tables' }, { kind: 'lan' }];
  const bracketViews: Place[] = season.has.bracket ? [{ kind: 'tables' }, { kind: 'bracket' }] : [];
  switch (place.kind) {
    case 'group': return season.tables.map((x) => x.group.place);
    case 'swiss': case 'lan': return lanViews;
    case 'tables': case 'bracket': return season.has.lan ? lanViews : bracketViews;
    case 'schedule': return place.unit ? season.units.map((u) => u.place) : [];
    case 'match': return matchesInOrder(season).map((m) => m.place);
    case 'team': return teamsInOrder(season).map((x) => x.place);
    case 'player': return season.team(place.team)?.players.map((p) => p.place) ?? [];
    case 'stats-page': {
      const group = PAGE_BY_ID.get(place.id)?.group;
      return PAGES.filter((p) => p.group === group).map((p) => ({ kind: 'stats-page', id: p.id }));
    }
    case 'rules': return place.section ? season.world.bundle.rules.map((s) => ({ kind: 'rules', section: ruleSlug(s.title) })) : [];
    default: return [];
  }
}

/** The same place with its readable ids (an address may use the real ids). */
export function canonical(season: Season, place: Place): Place {
  switch (place.kind) {
    case 'team': return season.team(place.id)?.place ?? place;
    case 'player': return season.player(place.team, place.id)?.place ?? place;
    case 'match': return season.match(place.id)?.place ?? place;
    case 'group': return season.table(place.id)?.group.place ?? place;
    default: return place;
  }
}

/** The neighbours in the list of siblings; null at its ends. */
export function neighbours(season: Season, place: Place): { prev: Place | null; next: Place | null } {
  const list = siblingsOf(season, place);
  const here = pathOf(canonical(season, place));
  const i = list.findIndex((p) => pathOf(p) === here);
  return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}

export interface StatsPageInfo { id: string; title: string; blurb: string; group: string; place: Place; main: boolean }
/** The 23 stats pages in the catalogue's order, with their titles for this tournament. */
export function statsPages(season: Season): StatsPageInfo[] {
  return PAGES.map((p) => ({ id: p.id, title: pageTitle(p, season.format), blurb: p.blurb, group: p.group, place: { kind: 'stats-page', id: p.id }, main: STATS_OVERVIEW_IDS.includes(p.id) }));
}
