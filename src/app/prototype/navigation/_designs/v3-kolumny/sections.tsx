'use client';

// The sections of the first column, each with one living line, and the words for a time.

import { BarChart3, CalendarDays, GitFork, Layers, ListOrdered, Network, Shield, Star, Sun, Target, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { useMemo } from 'react';
import { useNow, useSeason } from '../../_shared/context';
import type { Place } from '../../_shared/places';
import { recordOf } from '../../_shared/season/numbers';
import { tablesName } from '../../_shared/season/search';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey, DAY, words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';

export interface Section { place: Place; title: string; line: string | null; live: boolean; Icon: React.ComponentType<{ className?: string }> }

type T = ReturnType<typeof useTranslations>;

/** "dziś 20:30", "jutro 18:00", "śr. 21.10, 20:30". */
export function whenText(t: T, season: Season, at: number, now: number): string {
  const w = words(at, season.zone);
  const k = dayKey(at, season.zone);
  if (k === dayKey(now, season.zone)) return t('todayAt', { time: w.time });
  if (k === dayKey(now + DAY, season.zone)) return t('tomorrowAt', { time: w.time });
  return t('dayAt', { day: w.weekday, date: w.date, time: w.time });
}

const name = (season: Season, id: string | null) => season.team(id)?.name ?? shared('common.tbd');
export function liveText(t: T, season: Season, m: SeasonMatch): string {
  return t('liveVs', { a: name(season, m.a), b: name(season, m.b), score: `${m.scoreA ?? 0}:${m.scoreB ?? 0}` });
}

export function useSections(): Section[] {
  const t = useTranslations('v3');
  const season = useSeason();
  const now = useNow(60_000);
  return useMemo(() => {
    const { has } = season;
    const live = season.liveMatch;
    const next = season.nextMatch;
    const leader = season.leader;
    const bracketNext = season.bracket.find((m) => m.status === 'live') ?? season.bracket.find((m) => m.status === 'upcoming' && m.at !== null);
    const units = season.units.filter((u) => u.key.startsWith('r'));
    const unit = season.units[season.unitIndex];
    const kills = season.hasStats ? recordOf(season, 'kills') : null;
    const bracketLine = season.champion ? `${t('champion')}: ${season.champion.name}` : bracketNext?.at ? (bracketNext.status === 'live' ? liveText(t, season, bracketNext) : whenText(t, season, bracketNext.at, now)) : null;
    const list: [boolean, Section][] = [
      [true, { place: { kind: 'start' }, title: t('today'), line: words(now, season.zone).weekdayLong + ', ' + words(now, season.zone).dateLong, live: false, Icon: Sun }],
      [has.lan, { place: { kind: 'swiss' }, title: shared('places.swiss'), line: units.length && unit?.key.startsWith('r') ? t('roundOf', { n: Number(unit.key.slice(1)), all: units.length }) : null, live: false, Icon: Network }],
      [true, { place: { kind: 'tables' }, title: has.lan ? shared('places.table') : tablesName(season), line: leader ? t('leads', { team: leader.team.name, points: leader.points }) : season.drawn ? null : t('signedUp', { n: season.teams.length }), live: false, Icon: ListOrdered }],
      [has.lan, { place: { kind: 'lan' }, title: shared('places.lan'), line: bracketLine, live: bracketNext?.status === 'live', Icon: Trophy }],
      [has.bracket, { place: { kind: 'bracket' }, title: shared('places.bracket'), line: bracketLine, live: bracketNext?.status === 'live', Icon: GitFork }],
      [true, { place: { kind: 'schedule' }, title: shared('places.schedule'), line: live ? liveText(t, season, live) : next?.at ? whenText(t, season, next.at, now) : null, live: !!live, Icon: CalendarDays }],
      [true, { place: { kind: 'teams' }, title: shared('places.teams'), line: t('teamsCount', { n: season.teams.length }), live: false, Icon: Shield }],
      [true, { place: { kind: 'stats' }, title: shared('places.stats'), line: kills ? `${kills.text} ${shared('team.kills').toLowerCase()}, ${kills.name}` : null, live: false, Icon: BarChart3 }],
      [has.cards, { place: { kind: 'cards' }, title: shared('places.cards'), line: null, live: false, Icon: Layers }],
      [has.pickem, { place: { kind: 'pickem' }, title: shared('places.pickem'), line: null, live: false, Icon: Target }],
      [has.fantasy, { place: { kind: 'fantasy' }, title: shared('places.fantasy'), line: null, live: false, Icon: Star }],
    ];
    return list.flatMap(([on, s]) => (on ? [s] : []));
  }, [season, now, t]);
}
