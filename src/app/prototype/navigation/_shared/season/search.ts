// Search over everything that has an address: without Polish marks, every word must match, the
// start of a name counts more than its middle. The index is built once per season moment.

import { PAGES, pageTitle } from '@/components/stats-hub/catalog';
import { heroName } from '@/lib/stats-lab/heroes';
import type { Place } from '../places';
import { t } from '../text';
import { fold } from './slugs';
import { words } from './time';
import type { Season } from './season';

export type SearchGroup = 'sections' | 'players' | 'teams' | 'matches' | 'heroes' | 'rounds' | 'stats' | 'rules';
export const SEARCH_GROUPS: SearchGroup[] = ['sections', 'players', 'teams', 'matches', 'rounds', 'heroes', 'stats', 'rules'];

export interface SearchItem {
  id: string;
  group: SearchGroup;
  title: string;
  sub: string;
  place: Place;
  /** A crest or a Steam picture; heroes carry `heroId`. */
  image?: string | null;
  heroId?: number;
  /** Longer text that also matches, with less weight. */
  more?: string;
}
interface Entry { item: SearchItem; title: string; rest: string }
export interface SearchResult { group: SearchGroup; label: string; items: SearchItem[] }

/** "Dywizje", "Grupy" or "Tabela". */
export const tablesName = (season: Season): string => t(season.has.divisions ? 'places.divisions' : season.has.groups ? 'places.groups' : 'places.table');

export const ruleSlug = (title: string): string => fold(title).replace(/ /g, '-');

/** The places a menu could have, with their names; only the ones this tournament has. */
export function sections(season: Season): { place: Place; title: string }[] {
  const { has } = season;
  const list: [boolean, Place, string][] = [
    [true, { kind: 'start' }, t('places.start')],
    [has.lan, { kind: 'swiss' }, t('places.swiss')],
    [true, { kind: 'tables' }, tablesName(season)],
    [has.lan, { kind: 'lan' }, t('places.lan')],
    [has.bracket, { kind: 'bracket' }, t('places.bracket')],
    [true, { kind: 'schedule' }, t('places.schedule')],
    [true, { kind: 'teams' }, t('places.teams')],
    [true, { kind: 'stats' }, t('places.stats')],
    [true, { kind: 'stats-advanced' }, t('places.statsAdvanced')],
    [true, { kind: 'prep' }, t('places.prep')],
    [has.cards, { kind: 'cards' }, t('places.cards')],
    [has.pickem, { kind: 'pickem' }, t('places.pickem')],
    [has.fantasy, { kind: 'fantasy' }, t('places.fantasy')],
    [true, { kind: 'rules' }, t('places.rules')],
    [has.prizes, { kind: 'prizes' }, t('places.prizes')],
    [true, { kind: 'privacy' }, t('places.privacy')],
    [has.otherEditions, { kind: 'editions' }, t('places.editions')],
  ];
  return list.flatMap(([on, place, title]) => (on ? [{ place, title }] : []));
}

function matchItems(season: Season): SearchItem[] {
  return season.matches.flatMap((m): SearchItem[] => {
    const a = season.team(m.a);
    const b = season.team(m.b);
    if (!a || !b) return [];
    const when = m.at === null ? '' : words(m.at, season.zone).dateLong;
    return [{ id: `m:${m.id}`, group: 'matches', title: `${a.name} – ${b.name}`, sub: m.status === 'done' ? `${m.scoreA}:${m.scoreB}, ${when}` : when, place: m.place, image: a.logoUrl }];
  });
}

function heroItems(season: Season): SearchItem[] {
  if (!season.hasStats) return [];
  return season.model.heroes.filter((h) => h.picks > 0).map((h) => ({
    id: `h:${h.heroId}`, group: 'heroes', title: heroName(h.heroId), sub: t('search.hero', { picks: h.picks, wins: Math.round(h.wr * 100) }),
    place: { kind: 'stats-page', id: 'bohaterowie' }, heroId: h.heroId,
  }));
}

function buildIndex(season: Season): Entry[] {
  const { world } = season;
  const items: SearchItem[] = [
    ...sections(season).map(({ place, title }): SearchItem => ({ id: `s:${place.kind}`, group: 'sections', title, sub: '', place })),
    ...season.players.map((p): SearchItem => ({
      id: `p:${p.teamId}:${p.id}`, group: 'players', title: p.name, sub: [p.role, world.teamById.get(p.teamId)?.name].filter(Boolean).join(', '), place: p.place, image: p.avatar,
    })),
    ...season.teams.map((x): SearchItem => ({ id: `t:${x.id}`, group: 'teams', title: x.name, sub: x.tag ?? (season.drawn ? x.group?.name : null) ?? '', place: x.place, image: x.logoUrl })),
    ...matchItems(season),
    ...season.units.map((u): SearchItem => ({ id: `u:${u.key}`, group: 'rounds', title: u.label, sub: u.group, place: u.place })),
    ...(season.has.groups ? season.tables.map(({ group: g }): SearchItem => ({ id: `g:${g.id}`, group: 'rounds', title: g.name, sub: tablesName(season), place: g.place })) : []),
    ...heroItems(season),
    ...PAGES.map((p): SearchItem => ({ id: `x:${p.id}`, group: 'stats', title: pageTitle(p, season.format), sub: p.blurb, place: { kind: 'stats-page', id: p.id } })),
    ...world.bundle.rules.map((s): SearchItem => ({
      id: `r:${s.id}`, group: 'rules', title: s.title, sub: t('places.rules'), place: { kind: 'rules', section: ruleSlug(s.title) }, more: s.paragraphs.map((x) => x.body).join(' '),
    })),
  ];
  return items.map((item) => ({ item, title: ` ${fold(item.title)}`, rest: ` ${fold(`${item.sub} ${item.more ?? ''}`)}` }));
}

const kept = new WeakMap<object, Entry[]>();
function indexOf(season: Season): Entry[] {
  let index = kept.get(season.cut);
  if (!index) { index = buildIndex(season); kept.set(season.cut, index); }
  return index;
}

function score(entry: Entry, parts: string[]): number {
  let total = 0;
  for (const part of parts) {
    if (entry.title.startsWith(` ${part}`)) total += 8;
    else if (entry.title.includes(` ${part}`)) total += 5;
    else if (entry.title.includes(part)) total += 2;
    else if (entry.rest.includes(` ${part}`)) total += 1;
    else return 0;
  }
  return total + 1 / entry.title.length;
}

/** Everything that matches, best first, in groups (the group of the best hit comes first). */
export function search(season: Season, query: string, perGroup = 6): SearchResult[] {
  const parts = fold(query).split(' ').filter(Boolean);
  if (!parts.length) return [];
  const hits = indexOf(season).flatMap((entry) => { const s = score(entry, parts); return s ? [{ item: entry.item, s }] : []; }).sort((a, b) => b.s - a.s);
  const groups = new Map<SearchGroup, { best: number; items: SearchItem[] }>();
  for (const { item, s } of hits) {
    const g = groups.get(item.group) ?? { best: s, items: [] };
    if (g.items.length < perGroup) g.items.push(item);
    groups.set(item.group, g);
  }
  return [...groups]
    .sort(([a, x], [b, y]) => y.best - x.best || SEARCH_GROUPS.indexOf(a) - SEARCH_GROUPS.indexOf(b))
    .map(([group, { items }]) => ({ group, label: t(`search.groups.${group}`), items }));
}
