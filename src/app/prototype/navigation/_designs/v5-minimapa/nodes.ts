// What stands on the map, from the season at its moment: every drawn thing is a place with one
// living line. Pure apart from the season.

import { pathOf, samePlace, STATS_OVERVIEW_IDS, type Place } from '../../_shared/places';
import { recordOf } from '../../_shared/season/numbers';
import { statsPages } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import type { Persona } from '../../_shared/fixtures/persona';
import { t } from '../../_shared/text';
import { along, BOT, DIRE_CAMPS, MID, RADIANT_CAMPS, RIVER, SPOTS, TOP, type Pt } from './geo';

export type Kind = 'area' | 'ancient' | 'fountain' | 'tower' | 'creep' | 'rune' | 'camp' | 'pit' | 'shop' | 'secret' | 'outpost' | 'shrine' | 'throne' | 'tormentor' | 'courier' | 'ward' | 'station';

export interface MapNode {
  id: string;
  kind: Kind;
  place: Place;
  at: Pt;
  label: string;
  line?: string;
  /** Labelled on the big map even without the pointer. */
  major?: boolean;
  dire?: boolean;
  team?: Team | null;
  live?: boolean;
  /** A fallen tower: its round is played. */
  fallen?: boolean;
  current?: boolean;
  /** Shown on the phone's map (big enough to tap). */
  phone?: boolean;
  /** The next match: always labelled, it pings. */
  next?: boolean;
}

export interface Lane { id: 'top' | 'mid' | 'bot'; label: string; line?: string; place: Place; at: Pt; angle: number }

const tag = (season: Season, id: string | null) => season.team(id)?.name ?? t('common.tbd');
export const pairOf = (season: Season, m: SeasonMatch) => `${tag(season, m.a)} – ${tag(season, m.b)}`;

/** Up to `n` of a list, always keeping the first, the last and the one at `keep`. */
function thin<T>(list: T[], n: number, keep: number): T[] {
  if (list.length <= n) return list;
  const idx = new Set([0, list.length - 1, Math.max(0, keep)]);
  for (let i = 1; idx.size < n; i++) idx.add(Math.round((i * (list.length - 1)) / (n - 1)));
  return [...idx].sort((a, b) => a - b).slice(0, n).map((i) => list[i]);
}

/** The matches shown as runes: today's, else the next day that has any, else the last day played. */
export function runeMatches(season: Season): { list: SeasonMatch[]; label: string } {
  if (season.today.length) return { list: season.today, label: t('common.today') };
  const next = season.nextMatch;
  const day = next?.at ? season.matchesOn(next.at) : season.lastResults(1)[0]?.at ? season.matchesOn(season.lastResults(1)[0].at!) : [];
  const at = day[0]?.at;
  return { list: day, label: at ? words(at, season.zone).dateLong : '' };
}

export interface MapText { unread: (n: number) => string; kills: (value: string, player: string) => string }

export function buildMap(season: Season, persona: Persona, unread: number, tx: MapText): { nodes: MapNode[]; lanes: Lane[]; runeLabel: string } {
  const nodes: MapNode[] = [];
  const add = (n: MapNode) => nodes.push(n);

  // Our base: Start, the fountain (you), the shrine (privacy), the shop (rules), the courier (organizer).
  add({ id: 'start', kind: 'ancient', place: { kind: 'start' }, at: SPOTS.ancientR, label: t('places.start'), major: true, phone: true });
  const me = persona.key === 'guest';
  add({ id: 'you', kind: 'fountain', place: me ? { kind: 'signin' } : { kind: 'account', tab: persona.team ? 'matches' : 'profile' }, at: SPOTS.fountainR, label: me ? t('places.signin') : persona.name ?? t('places.account'), line: unread ? tx.unread(unread) : persona.team?.name, major: true, phone: true, live: unread > 0 });
  add({ id: 'privacy', kind: 'shrine', place: { kind: 'privacy' }, at: SPOTS.shrineR, label: t('places.privacy') });
  add({ id: 'rules', kind: 'shop', place: { kind: 'rules' }, at: SPOTS.shopR, label: t('places.rules'), major: true, phone: true });
  if (persona.isOrganizer) add({ id: 'admin', kind: 'courier', place: { kind: 'admin' }, at: SPOTS.courier, label: t('places.admin'), major: true, phone: true });
  if (persona.isCaster) add({ id: 'caster', kind: 'ward', place: { kind: 'caster' }, at: SPOTS.ward, label: t('places.caster'), major: true, phone: true });

  // The enemy base: the bracket or the LAN, its final, the prizes.
  const finalPlace: Place = season.has.lan ? { kind: 'lan' } : season.has.bracket ? { kind: 'bracket' } : { kind: 'tables' };
  const open = season.bracket.find((m) => m.status === 'live') ?? season.bracket.find((m) => m.status === 'upcoming' && m.a && m.b);
  add({ id: 'final', kind: 'ancient', dire: true, place: season.champion ? season.champion.place : finalPlace, at: SPOTS.ancientD, label: season.champion ? t('start.champion') : season.has.lan ? t('places.lan') : season.has.bracket ? t('places.bracket') : t('start.champion'), line: season.champion?.name ?? (open ? pairOf(season, open) : undefined), major: true, phone: true, team: season.champion });
  if (season.champion && (season.has.bracket || season.has.lan)) add({ id: 'bracket', kind: 'tower', dire: true, place: finalPlace, at: SPOTS.entranceD, label: season.has.lan ? t('places.lan') : t('places.bracket'), major: true, phone: true });
  if (season.has.prizes) add({ id: 'prizes', kind: 'throne', dire: true, place: { kind: 'prizes' }, at: SPOTS.throneD, label: t('places.prizes'), major: true, phone: true });

  // Mid: the season, a tower for every round (thinned to ten); a fallen one is played.
  const units = season.units;
  const shown = thin(units, 10, season.unitIndex);
  shown.forEach((u, i) => {
    const k = shown.length === 1 ? 0.5 : 0.14 + (0.72 * i) / (shown.length - 1);
    const done = u.matches.length > 0 && u.matches.every((m) => m.status === 'done');
    const live = u.matches.some((m) => m.status === 'live');
    add({ id: `u:${u.key}`, kind: 'tower', dire: k > 0.5, place: u.place, at: along(MID, k).p, label: u.label, line: u.matches.length ? `${u.matches.filter((m) => m.status === 'done').length}/${u.matches.length}` : undefined, fallen: done, live, current: units.indexOf(u) === season.unitIndex });
  });

  // Top: the tables, a station for each group (or Swiss and its table).
  const stations: { place: Place; label: string; team?: Team | null; line?: string; major: boolean }[] = season.has.lan
    ? [{ place: { kind: 'tables' }, label: t('places.table'), team: season.leader?.team, line: season.leader?.team.name, major: true }]
    : season.tables.length > 1 ? season.tables.map((x) => ({ place: x.group.place, label: x.group.name, team: x.rows[0]?.played ? x.rows[0].team : null, line: x.rows[0]?.played ? x.rows[0].team.name : undefined, major: season.tables.length <= 3 }))
      : [{ place: { kind: 'tables' }, label: tablesName(season), team: season.leader?.team, line: season.leader ? `${season.leader.team.name}, ${season.leader.points} pkt` : undefined, major: false }];
  stations.forEach((s, i) => add({ id: `g:${pathOf(s.place)}`, kind: 'station', place: s.place, at: along(TOP, stations.length === 1 ? (season.has.lan ? 0.62 : 0.5) : 0.22 + (0.56 * i) / (stations.length - 1)).p, label: s.label, line: s.line, team: s.team, major: s.major, phone: true }));

  // Bottom: the teams as creeps, the best furthest towards the enemy.
  const teams = [...season.teams];
  const span = teams.length > 1 ? teams.length - 1 : 1;
  teams.forEach((x, i) => add({ id: `t:${x.id}`, kind: 'creep', place: x.place, at: along(BOT, 0.94 - (0.84 * i) / span).p, label: x.name, line: season.drawn && season.rankOf(x.id) < 999 ? t('team.place', { n: season.rankOf(x.id) }) : undefined, team: x }));

  // The river: the day's matches as runes, and always the next match (yours, if you have a team).
  const runes = runeMatches(season);
  const nextM = season.liveMatch ?? (persona.team ? season.nextOf(persona.team.id) : null) ?? season.nextMatch;
  const r = runes.list.slice(0, 8);
  if (nextM && !r.some((m) => m.id === nextM.id)) r.unshift(nextM);
  r.forEach((m, i) => {
    const k = r.length === 1 ? 0.3 : i < Math.ceil(r.length / 2) ? 0.12 + (0.24 * i) / Math.max(1, Math.ceil(r.length / 2) - 1) : 0.64 + (0.26 * (i - Math.ceil(r.length / 2))) / Math.max(1, r.length - Math.ceil(r.length / 2) - 1);
    const w = m.at ? words(m.at, season.zone) : null;
    const isNext = m.id === nextM?.id;
    const when = w ? (runes.list.includes(m) ? w.time : `${w.weekday} ${w.date}, ${w.time}`) : '';
    add({ id: `m:${m.id}`, kind: 'rune', place: m.place, at: along(RIVER, k).p, label: pairOf(season, m), line: m.scoreA !== null ? `${m.scoreA}:${m.scoreB}` : when, live: m.status === 'live', phone: true, major: isNext, next: isNext });
  });

  // Roshan's pit: the records.
  const kills = recordOf(season, 'kills');
  const records = statsPages(season).find((p) => p.id === 'rekordy');
  add({ id: 'pit', kind: 'pit', place: { kind: 'stats-page', id: 'rekordy' }, at: SPOTS.pit, label: records?.title ?? t('places.stats'), line: kills ? tx.kills(kills.text, kills.name) : undefined, major: true, phone: true });
  add({ id: 'stats', kind: 'area', place: { kind: 'stats' }, at: [470, 745], label: t('places.stats'), major: true, phone: true });
  add({ id: 'advanced', kind: 'area', dire: true, place: { kind: 'stats-advanced' }, at: [530, 255], label: t('places.statsAdvanced'), major: true });

  // The jungles: the overview's pages in ours, the advanced ones in theirs; preparation is our last camp.
  const pages = statsPages(season);
  const main = pages.filter((p) => p.main && p.id !== 'rekordy');
  main.forEach((p, i) => add({ id: `s:${p.id}`, kind: 'camp', place: p.place, at: RADIANT_CAMPS[i], label: p.title }));
  add({ id: 'prep', kind: 'camp', place: { kind: 'prep' }, at: RADIANT_CAMPS[main.length] ?? RADIANT_CAMPS[RADIANT_CAMPS.length - 1], label: t('places.prep') });
  const adv = pages.filter((p) => !STATS_OVERVIEW_IDS.includes(p.id));
  adv.forEach((p, i) => add({ id: `s:${p.id}`, kind: 'camp', dire: true, place: p.place, at: DIRE_CAMPS[i % DIRE_CAMPS.length], label: p.title }));

  // Shops and outposts.
  add({ id: 'cards', kind: 'secret', place: { kind: 'cards' }, at: SPOTS.secretShop, label: t('places.cards'), major: true, phone: true, dire: true });
  if (season.has.pickem) add({ id: 'pickem', kind: 'outpost', place: { kind: 'pickem' }, at: SPOTS.outpostA, label: t('places.pickem'), major: true, phone: true, dire: true });
  if (season.has.fantasy) add({ id: 'fantasy', kind: 'outpost', place: { kind: 'fantasy' }, at: SPOTS.outpostB, label: t('places.fantasy'), major: true, phone: true });
  if (season.has.otherEditions) add({ id: 'editions', kind: 'tormentor', place: { kind: 'editions' }, at: SPOTS.tormentor, label: t('places.editions'), major: true, phone: true });

  const unit = season.units[season.unitIndex];
  const lanes: Lane[] = [
    { id: 'top', label: season.has.lan ? t('places.swiss') : tablesName(season), place: season.has.lan ? { kind: 'swiss' } : { kind: 'tables' }, ...pos(TOP, 0.5, -30) },
    { id: 'mid', label: t('places.schedule'), line: unit?.label, place: { kind: 'schedule' }, ...pos(MID, 0.5, -34) },
    { id: 'bot', label: t('places.teams'), line: t('common.teams', { n: season.teams.length }), place: { kind: 'teams' }, ...pos(BOT, 0.5, 34) },
  ];
  return { nodes, lanes, runeLabel: runes.label };
}

function pos(pts: Pt[], k: number, off: number): { at: Pt; angle: number } {
  const { p, angle } = along(pts, k);
  const a = ((angle + 90) * Math.PI) / 180;
  return { at: [p[0] + Math.cos(a) * off, p[1] + Math.sin(a) * off], angle };
}

/** Where the camera stands for a place, and how wide it looks (map units). */
export function cameraOf(season: Season, place: Place, nodes: MapNode[], lanes: Lane[]): { at: Pt; size: number } {
  const byPlace = nodes.find((n) => samePlace(n.place, place));
  const node = (id: string) => nodes.find((n) => n.id === id);
  const lane = (id: Lane['id']) => lanes.find((l) => l.id === id)!;
  switch (place.kind) {
    case 'start': return { at: [500, 500], size: 1000 };
    case 'schedule': return place.unit ? { at: (node(`u:${place.unit}`) ?? { at: lane('mid').at }).at, size: 200 } : { at: [500, 500], size: 380 };
    case 'teams': return { at: along(BOT, 0.5).p, size: 420 };
    case 'tables': return byPlace ? { at: byPlace.at, size: 260 } : { at: along(TOP, 0.5).p, size: 420 };
    case 'team': return { at: (byPlace ?? node('start')!).at, size: 170 };
    case 'player': { const team = season.team(place.team); return { at: (team && node(`t:${team.id}`)?.at) || along(BOT, 0.5).p, size: 110 }; }
    case 'match': {
      if (byPlace) return { at: byPlace.at, size: 150 };
      const m = season.match(place.id);
      const u = m ? season.unitOf(m) : null;
      return { at: (u && node(`u:${u.key}`)?.at) || [500, 500], size: 150 };
    }
    case 'stats': return { at: [440, 700], size: 420 };
    case 'stats-advanced': return { at: [560, 300], size: 420 };
    case 'card-game': return { at: SPOTS.secretShop, size: 140 };
    case 'notifications': case 'signin': return { at: SPOTS.fountainR, size: 200 };
    case 'account': return { at: SPOTS.fountainR, size: 200 };
    case 'rules': return { at: SPOTS.shopR, size: 220 };
    case 'prep': return { at: (node('prep') ?? node('pit')!).at, size: place.pair ? 150 : 220 };
    default: return byPlace ? { at: byPlace.at, size: 220 } : { at: [500, 500], size: 1000 };
  }
}

/** The things of the same kind on the same lane or jungle, in their order: what the rail lists and the arrows walk. */
export function chainOf(nodes: MapNode[], place: Place, current: MapNode | null): MapNode[] {
  const of = (kind: Kind, dire?: boolean) => nodes.filter((n) => n.kind === kind && (dire === undefined || !!n.dire === dire));
  if (current) {
    if (current.kind === 'camp') return of('camp', !!current.dire);
    if (['tower', 'creep', 'station', 'rune'].includes(current.kind)) return of(current.kind).filter((n) => current.kind !== 'tower' || n.id.startsWith('u:'));
    return [];
  }
  switch (place.kind) {
    case 'schedule': case 'match': return of('tower').filter((n) => n.id.startsWith('u:'));
    case 'teams': case 'player': return of('creep');
    case 'tables': case 'swiss': return of('station');
    case 'stats': return of('camp', false);
    case 'stats-advanced': return of('camp', true);
    default: return [];
  }
}
