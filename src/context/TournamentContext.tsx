"use client";

// The tournament of the page, for the client components that call `useTournament()`. The server
// loads it (src/app/[tournamentSlug]/layout.tsx, through platform/tenancy and one cached query) and
// seeds this provider with it, built from the new rows by `toTournamentConfig`; nothing here
// fetches. The theme's CSS variables are in the server's HTML too, so nothing is written to <html>.
// Outside a tournament (the root layout) the provider holds no tournament and the default theme.
// The API is the one the old provider had, so about a hundred components keep working unchanged.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { TournamentConfig, TournamentSummary, TournamentTheme } from '@/types/tournament';
import { PDL_THEME, LETNIA_THEME } from '@/lib/themes';
import { setErrorContext } from '@/platform/errors/context';

// Re-export themes for convenience
export { PDL_THEME, LETNIA_THEME };

const DEFAULT_THEME: TournamentTheme = LETNIA_THEME;
const NO_TOURNAMENTS: TournamentSummary[] = [];

interface TournamentContextType {
  tournament: TournamentConfig | null;
  tournamentSlug: string | null;
  theme: TournamentTheme;
  /** Always false: the tournament arrives with the page. */
  isLoading: boolean;
  error: string | null;

  /** Empty: no page lists other tournaments from here any more. */
  tournaments: TournamentSummary[];
  activeTournaments: TournamentSummary[];
  archivedTournaments: TournamentSummary[];

  /** Replaces the tournament for this page view only (old admin pages after a save). */
  setTournament: (tournament: TournamentConfig | null) => void;
  /** Does nothing: the slug comes from the address. */
  setTournamentSlug: (slug: string | null) => void;
  refreshTournaments: () => Promise<void>;
  /** Asks the server for the page again, which reads the tournament afresh. */
  refetchTournament: () => Promise<void>;

  isLegacyTournament: boolean;
  getTournamentPath: (path: string) => string;
}

const TournamentContext = createContext<TournamentContextType | undefined>(undefined);

interface TournamentProviderProps {
  children: ReactNode;
  /** The page's tournament, from the server; null outside a tournament. */
  tournament?: TournamentConfig | null;
}

export function TournamentProvider({ children, tournament: seeded = null }: TournamentProviderProps) {
  const router = useRouter();
  // A local replacement set by `setTournament`, valid only while the server's tournament is the same.
  const [override, setOverride] = useState<{ base: TournamentConfig | null; value: TournamentConfig | null } | null>(null);
  const tournament = override && override.base === seeded ? override.value : seeded;
  const tournamentSlug = seeded?.slug ?? null;

  useEffect(() => {
    setErrorContext({ tournamentId: tournament?.id ?? null, tournamentSlug: tournament?.slug ?? tournamentSlug });
  }, [tournament?.id, tournament?.slug, tournamentSlug]);

  const setTournament = useCallback((value: TournamentConfig | null) => setOverride({ base: seeded, value }), [seeded]);
  const setTournamentSlug = useCallback(() => {}, []);
  const refreshTournaments = useCallback(async () => {}, []);
  const refetchTournament = useCallback(async () => {
    setOverride(null);
    router.refresh();
  }, [router]);

  const getTournamentPath = useCallback((path: string): string => {
    if (!tournamentSlug) return path;
    // The tournament home is `/slug`, never `/slug/`: the trailing-slash form gets a 308, which a
    // client-side navigation does not survive.
    if (path === '' || path === '/') return `/${tournamentSlug}`;
    return `/${tournamentSlug}${path.startsWith('/') ? path : `/${path}`}`;
  }, [tournamentSlug]);

  const value = useMemo<TournamentContextType>(() => ({
    tournament,
    tournamentSlug,
    theme: tournament?.theme ?? DEFAULT_THEME,
    isLoading: false,
    error: null,
    tournaments: NO_TOURNAMENTS,
    activeTournaments: NO_TOURNAMENTS,
    archivedTournaments: NO_TOURNAMENTS,
    setTournament,
    setTournamentSlug,
    refreshTournaments,
    refetchTournament,
    // Letnia's old data lives outside `tournaments/{id}` in Firestore; the old pages read it there.
    isLegacyTournament: tournamentSlug === 'letnia',
    getTournamentPath,
  }), [tournament, tournamentSlug, setTournament, setTournamentSlug, refreshTournaments, refetchTournament, getTournamentPath]);

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
}

export function useTournament() {
  const context = useContext(TournamentContext);
  if (context === undefined) {
    throw new Error('useTournament must be used within a TournamentProvider');
  }
  return context;
}

// Helper hook to get current theme
export function useTournamentTheme() {
  const { theme } = useTournament();
  return theme;
}

// Helper hook to check tournament type
//
// Always branch on a positive flag (isSwiss / isLeague / isMmrLimited), never on
// a negation. `!isLeague` used to mean "MMR-limited" back when there were only
// two types; with a third type that reading is wrong, and a negated guard will
// silently hand Swiss tournaments the MMR-limited behaviour.
export function useTournamentType() {
  const { tournament } = useTournament();
  return {
    isLeague: tournament?.type === 'league',
    isMmrLimited: tournament?.type === 'mmr-limited',
    isSwiss: tournament?.type === 'swiss',
    type: tournament?.type,
  };
}
