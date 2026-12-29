// The search index's rows in words (server only): the tournament's places, its teams and players,
// its matches with their date or score, its steps and groups, the stats pages and the rules
// sections, in the tournament's language and time zone. `buildSearchIndex` (domain) makes the index.
//
// The steps here are a first cut (rounds, matchdays, the playoffs, Wiosenna's days) so that search
// finds them; WP-09c gives Terminarz its one way to cut a schedule into steps, and this uses it then.

import 'server-only';
import { buildRulebook } from '@/features/content';
import { STATS_PAGES, statsPageTitle } from '@/features/stats';
import { formatDate, type DateContext } from '@/platform/format';
import type { SiteFeatures } from './domain/navigation';
import type { Place } from './domain/places';
import type { SearchSource } from './domain/search';
import type { SearchRows } from './queries';

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export interface SearchContext extends DateContext {
  format: 'league' | 'mmr-limited' | 'swiss';
  features: SiteFeatures;
  prizes: boolean;
}

type Match = SearchRows['matches'][number];

/** The day of a moment in the tournament's time zone, as a step's name: `2026-06-22`. */
const dayOf = (iso: string, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));

function leagueSteps(list: Match[], t: Translate): SearchSource['steps'] {
  const pairs = [...new Map(list.filter((m) => m.matchday !== null).map((m) => [`${m.round}:${m.matchday}`, m])).values()]
    .sort((a, b) => a.round - b.round || (a.matchday ?? 0) - (b.matchday ?? 0));
  const legs = new Set(pairs.map((m) => m.round)).size > 1;
  return pairs.map((m) => ({
    place: { kind: 'schedule', step: legs ? `round-${m.round}-matchday-${m.matchday}` : `matchday-${m.matchday}` } as Place,
    title: legs ? t('steps.roundMatchday', { round: m.round, n: m.matchday ?? 0 }) : t('steps.matchday', { n: m.matchday ?? 0 }),
    sub: '',
  }));
}

function steps(rows: SearchRows, ctx: SearchContext, t: Translate): SearchSource['steps'] {
  const out: SearchSource['steps'] = [];
  const swiss = rows.matches.filter((m) => m.stageKind === 'swiss');
  for (const round of [...new Set(swiss.map((m) => m.round))].sort((a, b) => a - b)) {
    out.push({ place: { kind: 'schedule', step: `round-${round}` }, title: t('steps.round', { n: round }), sub: '' });
  }
  const groupStage = rows.matches.filter((m) => m.stageKind === 'round_robin');
  if (ctx.format === 'mmr-limited') {
    const days = [...new Set(groupStage.flatMap((m) => (m.scheduledAt ? [dayOf(m.scheduledAt, ctx.timeZone)] : [])))].sort();
    for (const day of days) out.push({ place: { kind: 'schedule', step: day }, title: formatDate(`${day}T12:00:00Z`, 'weekday', ctx), sub: '' });
  } else {
    out.push(...leagueSteps(groupStage, t));
  }
  if (rows.matches.some((m) => m.stageKind === 'bracket')) out.push({ place: { kind: 'schedule', step: 'playoffs' }, title: t('steps.playoffs'), sub: '' });
  const perStage = new Map<string, number>();
  for (const g of rows.groups) perStage.set(g.stageId, (perStage.get(g.stageId) ?? 0) + 1);
  const groupWord = t(ctx.format === 'league' ? 'places.divisions' : 'places.groups');
  for (const g of rows.groups) if ((perStage.get(g.stageId) ?? 0) > 1) out.push({ place: { kind: 'group', id: g.id }, title: g.name, sub: groupWord });
  return out;
}

function matchSub(m: Match, ctx: SearchContext): string {
  const when = m.scheduledAt ? formatDate(m.scheduledAt, 'weekday', ctx) : '';
  if (m.status !== 'completed' || m.scoreA === null || m.scoreB === null) return when;
  return when ? `${m.scoreA}:${m.scoreB}, ${when}` : `${m.scoreA}:${m.scoreB}`;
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
  const played = rows.matches.some((m) => m.status === 'completed');
  return {
    sections: sections(rows, ctx, t),
    teams: rows.teams,
    players: rows.players,
    matches: rows.matches.map((m) => ({ id: m.id, teamA: m.teamAId, teamB: m.teamBId, sub: matchSub(m, ctx) })),
    steps: steps(rows, ctx, t),
    // The stats pages only once there is something to count.
    statsPages: played ? STATS_PAGES.map((p) => ({ id: p.id, title: statsPageTitle(p, ctx.format), blurb: p.blurb })) : [],
    rules: sectionWords(rows.rules),
  };
}
