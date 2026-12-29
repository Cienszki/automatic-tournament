"use client";

import React, { createContext, useContext, useRef, useCallback, useState } from 'react';

interface HomeNavigationContextValue {
  /** Register the homepage's goToSection function. Pass null when unmounting. */
  registerGoToSection: (fn: ((index: number) => void) | null) => void;
  /** Scroll the homepage to a specific section index (no-op if not on homepage). */
  goToHomeSection: (index: number) => void;
  /** Returns true if the homepage is currently mounted and registered. */
  isHomeActive: () => boolean;
  /** The team ID to highlight/expand in the Teams section, or null. */
  highlightedTeamId: string | null;
  /** Directly set the highlighted team ID without scrolling. */
  setHighlightedTeamId: (id: string | null) => void;
  /** A stats-hub view (catalog id) the stats section should open, or null once it has. */
  statsView: string | null;
  /** Ask the stats section to open a view; the hub clears it after switching. */
  setStatsView: (view: string | null) => void;
}

const HomeNavigationContext = createContext<HomeNavigationContextValue>({
  registerGoToSection: () => {},
  goToHomeSection: () => {},
  isHomeActive: () => false,
  highlightedTeamId: null,
  setHighlightedTeamId: () => {},
  statsView: null,
  setStatsView: () => {},
});

export function HomeNavigationProvider({ children }: { children: React.ReactNode }) {
  const goToSectionRef = useRef<((index: number) => void) | null>(null);
  const [highlightedTeamId, setHighlightedTeamId] = useState<string | null>(null);
  const [statsView, setStatsView] = useState<string | null>(null);

  const registerGoToSection = useCallback((fn: ((index: number) => void) | null) => {
    goToSectionRef.current = fn;
  }, []);

  const goToHomeSection = useCallback((index: number) => {
    goToSectionRef.current?.(index);
  }, []);

  const isHomeActive = useCallback(() => goToSectionRef.current !== null, []);

  return (
    <HomeNavigationContext.Provider value={{ registerGoToSection, goToHomeSection, isHomeActive, highlightedTeamId, setHighlightedTeamId, statsView, setStatsView }}>
      {children}
    </HomeNavigationContext.Provider>
  );
}

export const useHomeNavigation = () => useContext(HomeNavigationContext);

/** All homepage sections in display order; optional ones are dropped by getHomeSections. */
const HOME_SECTION_ORDER = ['start', 'teams', 'stats', 'cards', 'pickem', 'my-team'] as const;
export type HomeSectionKey = (typeof HOME_SECTION_ORDER)[number];

export interface HomeSectionOptions {
  /** tournament.pickem?.enabled — a disabled Pick'em gets no section at all */
  pickemEnabled: boolean;
  /** Somebody is signed in: the account section ("my-team") is theirs */
  signedIn: boolean;
}

/** Sections FullScreenHomePage renders for this tournament/user, in order (index = section index). */
export function getHomeSections({ pickemEnabled, signedIn }: HomeSectionOptions): HomeSectionKey[] {
  return HOME_SECTION_ORDER.filter(key => (key !== 'pickem' || pickemEnabled) && (key !== 'my-team' || signedIn));
}

/**
 * `?view=` keys that open a view inside the stats section rather than a section of their own
 * (key → stats-hub catalog id). Rankings used to be a section; old links still land on it.
 */
export const STATS_VIEW_KEYS: Record<string, string> = { rankings: 'rankingi', prep: 'przygotowanie' };

/**
 * Section index for a view key (`?view=` values and navbar targets), or undefined when the
 * section doesn't exist. "rankings" lives in stats.
 * Sections before Pick'em never move, so callers that don't know signedIn can omit it —
 * "my-team" is always last.
 */
export function getHomeSectionIndex(view: string, { pickemEnabled, signedIn = true }: Pick<HomeSectionOptions, 'pickemEnabled'> & Partial<HomeSectionOptions>): number | undefined {
  const key = STATS_VIEW_KEYS[view] ? 'stats' : view;
  const index = getHomeSections({ pickemEnabled, signedIn }).indexOf(key as HomeSectionKey);
  return index === -1 ? undefined : index;
}
