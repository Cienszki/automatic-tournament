'use client';

// What the maths needs besides the season: the patches and how strong each hero is now (OpenDota), and
// how the heroes on the board did against the others. Asked of the live tool's routes, which read no
// Firestore. Its two other sources do: the players' public games (/api/draft-prep/history) and STRATZ's
// hero tables (/api/draft-prep/heroes) wait until PostgreSQL stores them (WP-66 parts 2 and 3); without
// them the engine uses the tournament's games and OpenDota's matchups, as it always did when they were missing.

import { useEffect, useState } from 'react';
import { authorization } from '@/features/accounts';
import type { MatchupTable } from '@/lib/draft-prep/engine';
import type { DpMeta } from '@/lib/draft-prep/types';

const getJson = async <T,>(url: string, headers?: Record<string, string>): Promise<T> => {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<T>;
};

let metaAsked: Promise<DpMeta> | null = null;
let metaHere: DpMeta | null = null;
/** Null until it is here; fetched once a visit. */
export function useMeta(): DpMeta | null | 'failed' {
  const [meta, setMeta] = useState<DpMeta | null | 'failed'>(metaHere);
  useEffect(() => {
    let left = false;
    metaAsked ??= getJson<DpMeta>('/api/draft-prep/meta').then((m) => (metaHere = m));
    metaAsked.then((m) => { if (!left) setMeta(m); }, () => { metaAsked = null; if (!left) setMeta('failed'); });
    return () => { left = true; };
  }, []);
  return meta;
}

type Rows = [hero: number, games: number, wins: number][];
const matchups = new Map<number, Promise<Rows>>();
/** The matchups of the heroes on the board. */
export function useMatchups(heroes: readonly (number | null)[]): MatchupTable {
  const [table, setTable] = useState<MatchupTable>(() => new Map());
  useEffect(() => {
    let left = false;
    for (const hero of heroes) {
      if (hero === null || table.has(hero)) continue;
      if (!matchups.has(hero)) matchups.set(hero, getJson<Rows>(`/api/draft-prep/matchups?hero=${hero}`).catch(() => []));
      void matchups.get(hero)!.then((rows) => {
        if (!left) setTable((now) => (now.has(hero) ? now : new Map(now).set(hero, new Map(rows.map(([other, games, wins]) => [other, [games, wins]])))));
      });
    }
    return () => { left = true; };
    // A hero that is here already is not asked for again; `table` only says which those are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroes]);
  return table;
}

export interface Found { account: string; name: string; avatar?: string }
/** People by nick, for a stand-in nobody has reported yet. */
export const searchPeople = (q: string): Promise<Found[]> =>
  authorization().then((who) => getJson<Found[]>(`/api/draft-prep/search?q=${encodeURIComponent(q)}`, who)).then((x) => (Array.isArray(x) ? x : []), () => []);
/** The account behind a named Steam address (steamcommunity.com/id/…); empty when it cannot be read. */
export const accountOfAddress = (url: string): Promise<string> =>
  authorization().then((who) => getJson<{ account?: string | null }>(`/api/draft-prep/resolve?url=${encodeURIComponent(url)}`, who)).then((x) => x.account ?? '', () => '');
