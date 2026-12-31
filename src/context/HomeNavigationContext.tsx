"use client";

import React, { createContext, useContext, useRef, useCallback } from 'react';

interface HomeNavigationContextValue {
  /** Register the homepage's goToSection function. Pass null when unmounting. */
  registerGoToSection: (fn: ((index: number) => void) | null) => void;
  /** Scroll the homepage to a specific section index (no-op if not on homepage). */
  goToHomeSection: (index: number) => void;
  /** Returns true if the homepage is currently mounted and registered. */
  isHomeActive: () => boolean;
}

const HomeNavigationContext = createContext<HomeNavigationContextValue>({
  registerGoToSection: () => {},
  goToHomeSection: () => {},
  isHomeActive: () => false,
});

export function HomeNavigationProvider({ children }: { children: React.ReactNode }) {
  const goToSectionRef = useRef<((index: number) => void) | null>(null);

  const registerGoToSection = useCallback((fn: ((index: number) => void) | null) => {
    goToSectionRef.current = fn;
  }, []);

  const goToHomeSection = useCallback((index: number) => {
    goToSectionRef.current?.(index);
  }, []);

  const isHomeActive = useCallback(() => goToSectionRef.current !== null, []);

  return (
    <HomeNavigationContext.Provider value={{ registerGoToSection, goToHomeSection, isHomeActive }}>
      {children}
    </HomeNavigationContext.Provider>
  );
}

export const useHomeNavigation = () => useContext(HomeNavigationContext);

/** All homepage sections in display order; optional ones are dropped by getHomeSections. */
const HOME_SECTION_ORDER = ['start', 'cards', 'pickem', 'my-team'] as const;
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
 * Section index for a view key (`?view=` values and navbar targets), or undefined when the
 * section doesn't exist (statistics are pages of their own: /stats).
 * Sections before Pick'em never move, so callers that don't know signedIn can omit it —
 * "my-team" is always last.
 */
export function getHomeSectionIndex(view: string, { pickemEnabled, signedIn = true }: Pick<HomeSectionOptions, 'pickemEnabled'> & Partial<HomeSectionOptions>): number | undefined {
  const index = getHomeSections({ pickemEnabled, signedIn }).indexOf(view as HomeSectionKey);
  return index === -1 ? undefined : index;
}
