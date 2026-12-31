'use client';

// A visitor's choice inside a page, kept in the address (`?stat=gpm`), so that a link and Back bring it
// again. The page's HTML shows the first choice; one named in the address is taken before the browser
// paints. Several choices of one page each own a parameter.

import { useCallback, useState } from 'react';
import { useBrowserLayoutEffect, useFrame } from '@/features/site/frame';
import type { StatsClub, StatsPerson } from '../domain/views/directory';
import { useStats } from './stats-context';

function write(key: string, value: string | null): void {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
}

/** `valid` tells a choice of the address from a made-up one; the first choice is never written out. */
export function useChoice<T extends string>(key: string, first: T, valid: (value: string) => boolean): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(first);
  useBrowserLayoutEffect(() => {
    const asked = new URLSearchParams(window.location.search).get(key);
    if (asked !== null && asked !== first && valid(asked)) setValue(asked as T);
    // Only the address the page was opened with is read; afterwards the page writes it.
  }, [key]);
  const choose = useCallback((next: T) => { setValue(next); write(key, next === first ? null : next); }, [key, first]);
  return [value, choose];
}

/** The person or team chosen on one page is the one the next page opens with. */
const remembered = new Map<string, string>();

/**
 * A player or a team, by id in the page and by readable name in the address. Without one in the address:
 * the one chosen last on another page, the visitor's own, then `first`.
 */
function useSubject(key: 'player' | 'team', list: readonly { id: string; slug: string | null }[], own: string | null | undefined, first: string): [string, (id: string) => void] {
  const [picked, setPicked] = useState<string | null>(null);
  useBrowserLayoutEffect(() => {
    const asked = new URLSearchParams(window.location.search).get(key);
    const found = (asked && list.find((x) => x.slug === asked || x.id === asked)?.id) || remembered.get(key);
    if (found && list.some((x) => x.id === found)) setPicked(found);
    // Only the address the page was opened with is read; afterwards the page writes it.
  }, [key]);
  const id = picked ?? (own && list.some((x) => x.id === own) ? own : first);
  const choose = (next: string) => {
    remembered.set(key, next);
    setPicked(next);
    // Two people of two teams may share a name: then the account stands in the address.
    const slug = list.find((x) => x.id === next)?.slug;
    write(key, slug && list.filter((x) => x.slug === slug).length === 1 ? slug : next);
  };
  return [id, choose];
}

/** The page's player: chosen, else the visitor's own, else `first`; among `ids` when a page knows only some. */
export function usePerson(first: string, ids?: ReadonlySet<string>): [StatsPerson, (id: string) => void] {
  const { people } = useStats();
  const { visitor } = useFrame();
  const [id, choose] = useSubject('player', people, visitor.steamId, first);
  const known = !ids || ids.has(id) ? id : first;
  return [people.find((p) => p.id === known) ?? people[0], choose];
}

/** The page's team: chosen, else the visitor's own, else `first`. */
export function useClub(first: string): [StatsClub, (id: string) => void] {
  const { clubs } = useStats();
  const { visitor } = useFrame();
  const [id, choose] = useSubject('team', clubs, visitor.places.team?.id, first);
  return [clubs.find((c) => c.id === id) ?? clubs[0], choose];
}
