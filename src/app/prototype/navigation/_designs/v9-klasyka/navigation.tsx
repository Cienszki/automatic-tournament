'use client';

// The navigation model: everything a frame needs to draw its navigation, as data. The side column
// (v10's rail) and the phone's tab bar read this one model, so a navigation draws and decides
// nothing about where things are: only how they look.
//
//   places    the words in order, each with its icon, where it opens and its key
//   current   the word of the page under everything (a match's sheet does not change it)
//   home      Start: the logo, or the word "Start" when the organizer has no inline logo
//   live      the live element (null on Start, where the moment says the same)
//   account   who is looking, and whether something waits for them

import { BarChart3, CalendarDays, Home, Layers, ListOrdered, Shield, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useMyTeam, useNotifications, usePersona, useSeason } from '../../_shared/context';
import type { Place } from '../../_shared/places';
import type { Season } from '../../_shared/season/season';
import type { Team } from '../../_shared/season/world';
import { shownWords, wordOf, wordPlace, type Word } from './model';
import { useLive, useTodos, type LiveState } from './Header';

export interface NavEntry {
  id: Word;
  label: string;
  Icon: LucideIcon;
  /** Where the word opens now. */
  place: Place;
  current: boolean;
  /** Something waits here (a captain's open task). */
  dot: boolean;
  /** Its key on the keyboard ("1"…). */
  key: string;
}

export interface NavigationModel {
  here: Place;
  places: NavEntry[];
  current: Word | null;
  home: { place: Place; logo: boolean; current: boolean; key: string };
  live: LiveState;
  account: { guest: boolean; name: string | null; avatar: string | null; dot: boolean; team: Team | null };
  search: { open: () => void };
}

export const ICONS: Record<Word, LucideIcon> = { start: Home, schedule: CalendarDays, tables: ListOrdered, teams: Shield, stats: BarChart3, cards: Layers, myteam: Users };

/** The unit (round, matchday, day) a place shows; the current one when it names none. */
export function unitIndexOf(season: Season, here: Place): number {
  if (here.kind === 'schedule' && here.unit) return season.units.findIndex((u) => u.key === here.unit);
  if (here.kind === 'match') { const m = season.match(here.id); const u = m ? season.unitOf(m) : null; return u ? season.units.indexOf(u) : season.unitIndex; }
  return season.unitIndex;
}

/** The team a place shows: the one in its address, else (Drużyny opens a team at once) the visitor's own or the first. */
export function teamShown(season: Season, here: Place, mine: Team | null): Team | null {
  if (here.kind === 'team') return season.team(here.id);
  if (here.kind === 'player') return season.team(here.team);
  if (here.kind === 'teams') return mine ?? season.teams[0] ?? null;
  return null;
}

/**
 * The model for the page under everything (`here`). `placeOf` lets a frame open a word somewhere
 * else than its door (the pages one under another keep each place where the visitor left it).
 */
export function useNavigation(here: Place, options: { openSearch: () => void; placeOf?: (word: Word) => Place | null }): NavigationModel {
  const season = useSeason();
  const persona = usePersona();
  const mine = useMyTeam();
  const { theme } = useTournament();
  const t = useTranslations('v9');
  const live = useLive();
  const todos = useTodos();
  const unread = useNotifications().some((n) => n.unread);
  const logo = !!theme.inlineLogoUrl;
  const { openSearch, placeOf } = options;
  return useMemo(() => {
    const current = wordOf(here);
    const words = shownWords(season, { logo, team: !!persona.team && !!mine });
    const places = words.map((id, i): NavEntry => ({
      id, label: t(`words.${id}`), Icon: ICONS[id], place: placeOf?.(id) ?? wordPlace(season, id), current: id === current, key: String(i + 1),
      dot: id === 'myteam' && (todos.roster || todos.availability),
    }));
    return {
      here, places, current,
      home: { place: placeOf?.('start') ?? { kind: 'start' }, logo, current: current === 'start', key: logo ? '0' : '1' },
      live: current === 'start' ? null : live,
      account: { guest: persona.key === 'guest', name: persona.name, avatar: persona.avatar, dot: unread, team: persona.team },
      search: { open: openSearch },
    };
  }, [season, here, persona, mine, logo, t, live, todos.roster, todos.availability, unread, openSearch, placeOf]);
}
