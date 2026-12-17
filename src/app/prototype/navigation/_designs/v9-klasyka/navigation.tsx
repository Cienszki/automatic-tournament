'use client';

// The navigation model: everything a frame needs to draw its navigation, as data. The top bar of v9,
// its phone tab bar and every side navigation of v10 read this one model, so a new variant draws
// and decides nothing about where things are: only how they look.
//
//   places    the words in order, each with its icon, where it opens, its key and its nested items
//   current   the word of the page under everything (a match's sheet does not change it)
//   home      Start: the logo, or the word "Start" when the organizer has no inline logo
//   live      the live element (null on Start, where the moment card says the same)
//   account   who is looking, and whether something waits for them
//   fold      the folded state of a side column

import { BarChart3, CalendarDays, Home, Layers, ListOrdered, Shield, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, useContext, useMemo } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useMyTeam, useNotifications, usePersona, useSeason } from '../../_shared/context';
import type { Place } from '../../_shared/places';
import type { Season } from '../../_shared/season/season';
import type { Team } from '../../_shared/season/world';
import { categories, categoryOf, same, shownWords, tableItems, wordOf, wordPlace, type Word } from './model';
import { useLive, useTodos, type LiveState } from './Header';

export interface NavItem {
  key: string;
  label: string;
  /** A shorter label for a narrow place ("R3", "14"). */
  short?: string;
  /** The heading it stands under ("Rundy", "Playoffy", "październik"). */
  group?: string;
  /** A word above or beside the short label (a weekday). */
  sub?: string;
  place: Place;
  current: boolean;
  team?: Team | null;
  color?: string | null;
  live?: boolean;
  /** Every match of it is played. */
  done?: boolean;
  /** The visitor's own team. */
  mine?: boolean;
  /** A category's pages. */
  children?: NavItem[];
}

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
  /** Its second row, or the items nested under it in a side column; empty for Start, Gra karciana, Moja drużyna. */
  items: NavItem[];
}

export interface NavigationModel {
  here: Place;
  places: NavEntry[];
  current: Word | null;
  home: { place: Place; logo: boolean; current: boolean; key: string };
  live: LiveState;
  account: { guest: boolean; name: string | null; avatar: string | null; dot: boolean; team: Team | null };
  search: { open: () => void };
  fold: { folded: boolean; toggle: () => void };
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

function itemsOf(word: Word, season: Season, here: Place, mine: Team | null, text: (key: string) => string): NavItem[] {
  const inside = wordOf(here) === word;
  switch (word) {
    case 'schedule': {
      const at = inside ? unitIndexOf(season, here) : -1;
      return season.units.map((u, i) => ({
        key: u.key, label: u.label, short: u.short, group: u.group, sub: u.shortSub, place: u.place, current: i === at,
        live: u.matches.some((m) => m.status === 'live'), done: u.matches.length > 0 && u.matches.every((m) => m.status === 'done' || m.status === 'bye'),
      }));
    }
    case 'tables':
      return tableItems(season).map((x) => ({ key: x.label, label: x.label, place: x.place, color: x.color ?? null, current: inside && same(x.place, here) }));
    case 'teams': {
      const shown = inside ? teamShown(season, here, mine) : null;
      return season.teams.map((x) => ({ key: x.id, label: x.name, place: x.place, team: x, current: x.id === shown?.id, mine: x.id === mine?.id }));
    }
    case 'stats': {
      const current = inside ? categoryOf(here) : null;
      return categories(season, text).map((c) => ({
        key: c.id, label: text(`stats.categories.${c.id}`), place: c.pages[0].place, current: c.id === current,
        children: c.pages.map((p) => ({ key: p.title, label: p.title, sub: p.blurb, place: p.place, current: inside && same(p.place, here) })),
      }));
    }
    default: return [];
  }
}

const FoldContext = createContext<NavigationModel['fold']>({ folded: false, toggle: () => {} });
export const FoldProvider = FoldContext.Provider;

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
  const fold = useContext(FoldContext);
  const unread = useNotifications().some((n) => n.unread);
  const logo = !!theme.inlineLogoUrl;
  const { openSearch, placeOf } = options;
  return useMemo(() => {
    const current = wordOf(here);
    const words = shownWords(season, { logo, team: !!persona.team && !!mine });
    const places = words.map((id, i): NavEntry => ({
      id, label: t(`words.${id}`), Icon: ICONS[id], place: placeOf?.(id) ?? wordPlace(season, id), current: id === current, key: String(i + 1),
      dot: id === 'myteam' && (todos.roster || todos.availability), items: itemsOf(id, season, here, mine, t),
    }));
    return {
      here, places, current,
      home: { place: placeOf?.('start') ?? { kind: 'start' }, logo, current: current === 'start', key: logo ? '0' : '1' },
      live: current === 'start' ? null : live,
      account: { guest: persona.key === 'guest', name: persona.name, avatar: persona.avatar, dot: unread, team: persona.team },
      search: { open: openSearch },
      fold,
    };
  }, [season, here, persona, mine, logo, t, live, todos.roster, todos.availability, unread, openSearch, placeOf, fold]);
}
