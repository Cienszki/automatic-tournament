'use client';

// The running order: every place of the site as an item of the programme, in blocks, and the line
// each one carries in the lower third.

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { pathOf, samePlace, sectionOf, type Place } from '../../_shared/places';
import { recordOf } from '../../_shared/season/numbers';
import { statsPages, titleOf } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import type { Season } from '../../_shared/season/season';
import { dayKey, DAY, words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';

export interface Item { place: Place; title: string; team?: Team | null; live?: boolean }
export interface Block { id: 'show' | 'games' | 'teams' | 'stats' | 'studio'; title: string; items: Item[] }

type T = ReturnType<typeof useTranslations>;

export function whenText(t: T, season: Season, at: number, now: number): string {
  const w = words(at, season.zone);
  const k = dayKey(at, season.zone);
  if (k === dayKey(now, season.zone)) return t('lines.today', { time: w.time });
  if (k === dayKey(now + DAY, season.zone)) return t('lines.tomorrow', { time: w.time });
  return t('lines.day', { day: w.weekday, date: w.date, time: w.time });
}

export function useRunningOrder(): { blocks: Block[]; flat: Item[] } {
  const t = useTranslations('v6');
  const season = useSeason();
  const persona = usePersona();
  return useMemo(() => {
    const { has } = season;
    const item = (place: Place, extra: Partial<Item> = {}): Item => ({ place, title: titleOf(season, place), ...extra });
    const games: Item[] = [
      ...(has.lan ? [item({ kind: 'swiss' })] : []),
      { place: { kind: 'tables' }, title: has.lan ? shared('places.table') : tablesName(season) },
      ...(season.has.groups && !has.lan ? season.tables.map((x) => item(x.group.place)) : []),
      ...(has.lan ? [item({ kind: 'lan' })] : []), ...(has.bracket ? [item({ kind: 'bracket' })] : []),
      { place: { kind: 'schedule' }, title: shared('places.schedule'), live: !!season.liveMatch },
      ...(season.liveMatch ? [item(season.liveMatch.place, { live: true })] : []),
      item({ kind: 'prep' }),
    ];
    const studio: Item[] = [
      ...(has.cards ? [item({ kind: 'cards' })] : []), ...(has.pickem ? [item({ kind: 'pickem' })] : []), ...(has.fantasy ? [item({ kind: 'fantasy' })] : []),
      item({ kind: 'rules' }), ...(has.prizes ? [item({ kind: 'prizes' })] : []), item({ kind: 'privacy' }), ...(has.otherEditions ? [item({ kind: 'editions' })] : []),
      persona.key === 'guest' ? item({ kind: 'signin' }) : { place: { kind: 'account', tab: 'profile' } as Place, title: shared('places.account') },
      ...(persona.key !== 'guest' ? [item({ kind: 'notifications' })] : []),
      ...(persona.isCaster ? [item({ kind: 'caster' })] : []), ...(persona.isOrganizer ? [item({ kind: 'admin' })] : []),
    ];
    const blocks: Block[] = [
      { id: 'show', title: t('blocks.show'), items: [{ place: { kind: 'start' }, title: t('programme') }] },
      { id: 'games', title: t('blocks.games'), items: games },
      { id: 'teams', title: t('blocks.teams'), items: [item({ kind: 'teams' }), ...season.teams.map((x) => item(x.place, { team: x }))] },
      { id: 'stats', title: t('blocks.stats'), items: [item({ kind: 'stats' }), ...statsPages(season).map((p) => item(p.place)), item({ kind: 'stats-advanced' })] },
      { id: 'studio', title: t('blocks.studio'), items: studio },
    ];
    // The order the arrows walk and the digits cut to: every section first.
    const flat = blocks.flatMap((b) => b.items);
    return { blocks, flat };
  }, [season, persona, t]);
}

/** The items 1 to 9 cut to: Program and the sections. */
export function cuts(flat: Item[]): Item[] {
  return flat.filter((x) => ['start', 'swiss', 'tables', 'lan', 'bracket', 'schedule', 'teams', 'stats', 'cards', 'pickem', 'fantasy', 'rules'].includes(x.place.kind)).slice(0, 9);
}

/** The item of the running order that a place belongs to (a player belongs to their team). */
export function itemIndex(flat: Item[], place: Place): number {
  const exact = flat.findIndex((x) => samePlace(x.place, place));
  if (exact >= 0) return exact;
  const parent: Place | null = place.kind === 'player' ? { kind: 'team', id: place.team } : place.kind === 'match' || (place.kind === 'schedule' && place.unit) ? { kind: 'schedule' } : place.kind === 'account' || place.kind === 'signin' ? { kind: 'account', tab: 'profile' } : place.kind === 'rules' ? { kind: 'rules' } : place.kind === 'prep' ? { kind: 'prep' } : null;
  if (parent) { const i = flat.findIndex((x) => pathOf(x.place) === pathOf(parent)); if (i >= 0) return i; }
  const section = sectionOf(place);
  return flat.findIndex((x) => sectionOf(x.place) === section);
}

/** The lower third's line for a place: one living fact. */
export function useLine(place: Place): string | null {
  const t = useTranslations('v6');
  const season = useSeason();
  const now = useNow(60_000);
  return useMemo(() => {
    switch (place.kind) {
      case 'tables': case 'group': { const row = place.kind === 'group' ? season.table(place.id)?.rows[0] : season.leader; return row && row.played ? t('lines.leads', { team: row.team.name, points: row.points }) : null; }
      case 'swiss': { const u = season.units[season.unitIndex]; const all = season.units.filter((x) => x.key.startsWith('r')).length; return u?.key.startsWith('r') ? t('lines.round', { n: Number(u.key.slice(1)), all }) : null; }
      case 'schedule': { const m = season.liveMatch ?? season.nextMatch; return place.unit ? season.unit(place.unit)?.label ?? null : m?.at ? (m.status === 'live' ? `${shared('common.live')}: ${titleOf(season, m.place)}` : `${whenText(t, season, m.at, now)}: ${titleOf(season, m.place)}`) : null; }
      case 'teams': return season.drawn ? t('lines.teams', { n: season.teams.length }) : t('lines.signed', { n: season.teams.length });
      case 'team': { const r = season.recordOfTeam(place.id); const team = season.team(place.id); const rank = team ? season.rankOf(team.id) : 999; return [rank < 999 ? shared('team.place', { n: rank }) : null, r.w + r.l + r.d ? t('lines.played', { w: r.w, l: r.l }) : null, team?.tag].filter(Boolean).join(' · ') || null; }
      case 'player': { const p = season.player(place.team, place.id); return p ? [p.role, season.team(place.team)?.name].filter(Boolean).join(' · ') : null; }
      case 'match': { const m = season.match(place.id); if (!m) return null; return m.status === 'live' ? shared('common.live') : m.at !== null ? `${whenText(t, season, m.at, now)} · ${t('lines.bo', { n: m.bestOf })}` : t('lines.bo', { n: m.bestOf }); }
      case 'stats': { const k = season.hasStats ? recordOf(season, 'kills') : null; return k ? `${k.text} ${shared('team.kills').toLowerCase()}, ${k.name}` : null; }
      case 'stats-advanced': return null;
      case 'bracket': case 'lan': return season.champion ? `${t('scenes.champion')}: ${season.champion.name}` : null;
      case 'rules': return season.world.bundle.config.name;
      default: return null;
    }
  }, [place, season, now, t]);
}
