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
  /** The schedule's part of the index (`scheduleToFind`). */
  schedule: Pick<SearchSource, 'matches' | 'steps'> & { played: boolean };
}

function groups(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource['steps'] {
  const out: SearchSource['steps'] = [];
  const perStage = new Map<string, number>();
  for (const g of rows.groups) perStage.set(g.stageId, (perStage.get(g.stageId) ?? 0) + 1);
  const groupWord = t(ctx.format === 'league' ? 'places.divisions' : 'places.groups');
  for (const g of rows.groups) if ((perStage.get(g.stageId) ?? 0) > 1) out.push({ place: { kind: 'group', id: g.id }, title: g.name, sub: groupWord });
  return out;
}

function sections(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource['sections'] {
  const many = new Set(rows.groups.map((g) => g.stageId)).size < rows.groups.length;
  const tables = t(ctx.format === 'league' && many ? 'places.divisions' : many ? 'places.groups' : 'places.table');
  const list: [boolean, Place, string][] = [
    [true, { kind: 'schedule' }, t('places.schedule')],
    [true, { kind: 'tables' }, tables],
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
  return list.flatMap(([on, place, title]) => (on ? [{ place, title }] : []));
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
