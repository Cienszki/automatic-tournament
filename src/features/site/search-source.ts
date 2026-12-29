// The search index's rows in words (server only): the tournament's places, its teams and players,
// its groups, the stats pages and the rules sections, in the tournament's language. Its matches and
// the steps of Terminarz come ready from the schedule. `buildSearchIndex` (domain) makes the index.

import 'server-only';
import { buildRulebook } from '@/features/content';
import { STATS_PAGES, statsPageTitle } from '@/features/stats';
import type { SiteFeatures } from './domain/navigation';
import type { Place } from './domain/places';
import type { SearchSource } from './domain/search';
import type { SearchRows } from './queries';

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export interface SearchContext {
  format: 'league' | 'mmr-limited' | 'swiss';
  features: SiteFeatures;
  prizes: boolean;
  /** Tabela's pages this tournament has, in the order of their tabs. */
  tables: Place[];
  /** A group's address by its id. */
  groupSlug: (id: string) => string;
  /** The schedule's part of the index (`scheduleToFind`). */
  schedule: Pick<SearchSource, 'matches' | 'steps'> & { played: boolean };
}

/**
 * Tabela's pages by the words of the rail and of their tabs, both of which people type: a Swiss chart
 * is Drabinka in the rail and Swiss on its tab, the groups are Tabela and Grupy.
 */
const TABLES_WORDS: Partial<Record<Place['kind'], { title: string; sub: string }>> = {
  swiss: { title: 'words.bracket', sub: 'places.swiss' }, bracket: { title: 'places.playoffs', sub: 'words.bracket' }, lan: { title: 'places.lan', sub: '' },
};

function groups(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource['steps'] {
  const out: SearchSource['steps'] = [];
  const perStage = new Map<string, number>();
  for (const g of rows.groups) perStage.set(g.stageId, (perStage.get(g.stageId) ?? 0) + 1);
  const groupWord = t(ctx.format === 'league' ? 'places.divisions' : 'places.groups');
  for (const g of rows.groups) if ((perStage.get(g.stageId) ?? 0) > 1) out.push({ place: { kind: 'group', id: ctx.groupSlug(g.id) }, title: g.name, sub: groupWord });
  return out;
}

function sections(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource['sections'] {
  const many = new Set(rows.groups.map((g) => g.stageId)).size < rows.groups.length;
  const tables = { title: ctx.format === 'league' && many ? 'places.divisions' : many ? 'places.groups' : 'places.table', sub: many ? 'words.tables' : '' };
  const list: [on: boolean, place: Place, title: string, sub?: string][] = [
    [true, { kind: 'schedule' }, t('places.schedule')],
    ...ctx.tables.map((place): [boolean, Place, string, string] => { const { title, sub } = TABLES_WORDS[place.kind] ?? tables; return [true, place, t(title), sub && t(sub)]; }),
    [true, { kind: 'teams' }, t('places.teams')],
    [true, { kind: 'stats' }, t('places.stats')],
    [true, { kind: 'prep' }, t('places.prep')],
    [ctx.features.pickem, { kind: 'pickem' }, t('places.pickem')],
    [ctx.features.fantasy, { kind: 'fantasy' }, t('places.fantasy')],
    [ctx.features.cards, { kind: 'cards' }, t('places.cards')],
    [rows.rules.length > 0, { kind: 'rules' }, t('places.rules')],
    [ctx.prizes, { kind: 'prizes' }, t('places.prizes')],
    [true, { kind: 'privacy' }, t('places.privacy')],
  ];
  return list.flatMap(([on, place, title, sub = '']) => (on ? [{ place, title, sub }] : []));
}

/** A section by its word in the address (`/rules/spoznienia`), as the rules page names it. */
const sectionWords = (rules: SearchRows['rules']): SearchSource['rules'] =>
  buildRulebook(rules.map((r, position) => ({ ...r, position, paragraphs: [] }))).map(({ slug, title }) => ({ id: slug, title }));

export function searchSourceOf(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource {
  const { played, matches, steps } = ctx.schedule;
  return {
    sections: sections(rows, ctx, t),
    teams: rows.teams,
    players: rows.players,
    matches,
    steps: [...steps, ...groups(rows, ctx, t)],
    // The stats pages only once there is something to count.
    statsPages: played ? STATS_PAGES.map((p) => ({ id: p.id, title: statsPageTitle(p, ctx.format), blurb: p.blurb })) : [],
    rules: sectionWords(rows.rules),
  };
}
