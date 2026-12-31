'use client';

// Opening match preparation from the old match cards, which know the teams by their ids (the page
// redirects to their names). The preset below points the old tool at a match; only the navigation
// prototype still shows that tool.

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useTournament } from '@/context/TournamentContext';

export const PRESET_EVENT = 'draft-prep:preset';
export const prepStorageKey = (tid: string) => `draft-prep:${tid}`;

/**
 * Point the prep tool at a match. With `us` the sides are fixed (my-team page); with only a pair the
 * captain's own team becomes "us" if it plays, else the first one (resolved by the tool).
 */
export function presetMatchPrep(tid: string, teams: { us?: string; them?: string; pair?: [string, string] }) {
  try {
    const s = JSON.parse(localStorage.getItem(prepStorageKey(tid)) || '{}');
    const n = teams.us && teams.them ? { ...s, pair: [teams.us, teams.them], pairUs: teams.us } : { ...s, pair: teams.pair, pairUs: undefined };
    localStorage.setItem(prepStorageKey(tid), JSON.stringify(n));
    window.dispatchEvent(new Event(PRESET_EVENT));
  } catch { /* storage blocked: the tool falls back to its own defaults */ }
}

/** Opens match preparation on a match: with `us` the visitor's own side comes first. */
export function useOpenMatchPrep() {
  const { getTournamentPath } = useTournament();
  const router = useRouter();
  return useCallback((teams: { us: string; them: string } | { pair: [string, string] }) => {
    const [us, them] = 'pair' in teams ? teams.pair : [teams.us, teams.them];
    router.push(getTournamentPath(`/prep/${encodeURIComponent(us)}/${encodeURIComponent(them)}`));
  }, [getTournamentPath, router]);
}
