'use client';

// What every part of the frame shares: the tournament's frame data (from the server), the place of
// the address, who is looking (asked for after the page is shown), the navigation model, the page's
// folder tabs, search, and moving. The layout that holds it stays mounted across moves (Next's
// client navigation), so none of this is read again on a move.

import { usePathname, useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { navigationModel, type NavigationModel } from '../domain/navigation';
import { parsePath, type Place, type PlaceKind } from '../domain/places';
import { hrefOf, isBuilt } from '../domain/redirects';
import type { FrameData } from '../frame-data';
import { closeLayers, moveFromLayers } from './layers';
import { moveScope, startMove, type MoveScope } from './motion';
import { useVisitorPlaces, type VisitorView } from './use-visitor';

/** One row of folder tabs: its name for a screen reader, and its tabs. `current`: the tab that stands for the page when the address does not say it (Statystyki's kinds). */
export interface TabRow {
  label: string;
  current?: string | null;
  tabs: { key: string; place: Place; label: string; /** Written out, for the phone's bar ("23–26 lipca"). */ title?: string; group?: string; dot?: boolean }[];
}

/** Where ← and → lead on a page whose neighbours are not tabs (Drużyny: the next team, or the next player). */
export interface Beside { prev: Place | null; next: Place | null; /** Their words in the list of keys. */ labels: { prev: string; next: string }; /** The move takes the place of this one in the history. */ replace?: boolean }

interface FrameContextValue {
  data: FrameData;
  /** The place of the address. */
  here: Place;
  visitor: VisitorView;
  model: NavigationModel;
  /** A place's address as a link (`hrefOf`). */
  href: (place: Place) => string;
  /**
   * Moves to an address: a page of the frame through "Mgła", any other page as Next moves. A match opens
   * over the page that is shown, which stays as it is; from one match to another its window stays open.
   */
  go: (href: string, options?: { replace?: boolean }) => void;
  /** The place a move inside Drużyny is on its way to: its band shows it before its page is here. */
  going: Place | null;
  /** The match whose window is open over the page (its address), or null. */
  match: string | null;
  /** Whether that window was opened from the page under it: then closing it goes back there. */
  openedHere: (match: string) => boolean;
  /** Closes the window: back to the page it was opened from, or to `home` when a link opened it. */
  closeMatch: (home: string) => void;
  /** A move is on its way: what stays on the page may step back for what comes. */
  moving: boolean;
  /** A move asked for more than 150 ms ago and not shown yet: the 2 px line. */
  slow: boolean;
  tabs: TabRow[] | null;
  setTabs: (rows: TabRow[] | null) => void;
  beside: Beside | null;
  setBeside: (beside: Beside | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean | ((open: boolean) => boolean)) => void;
  /** The list of keys (`?`) is open. */
  keysOpen: boolean;
  setKeysOpen: (open: boolean) => void;
}

const FrameContext = createContext<FrameContextValue | null>(null);

export function useFrame(): FrameContextValue {
  const value = useContext(FrameContext);
  if (!value) throw new Error('useFrame: outside the frame');
  return value;
}

/** The path after the tournament's own address, or null when the address is not under it. */
export function pathAfter(base: string, pathname: string): string | null {
  if (!base) return pathname;
  if (pathname === base) return '';
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : null;
}

const SLOW_MS = 150;

const TEAM_KINDS: readonly PlaceKind[] = ['teams', 'team', 'player'];
/** A move inside Drużyny: its band stays and moves by itself ("Herb"), so the page is neither blurred nor scrolled. */
export const staysInTeams = (from: Place, to: Place): boolean => TEAM_KINDS.includes(from.kind) && TEAM_KINDS.includes(to.kind);

/**
 * Moves, and the 2 px line: Next's navigation runs inside a React transition, so the line shows only
 * while the new page really is on its way (`isPending`) and longer than 150 ms, and goes the moment it
 * is shown, whatever changed in the address (the path, or only the query).
 */
function useMoves(data: FrameData, here: Place, match: string | null, pathname: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [slow, setSlow] = useState(false);
  const [going, setGoing] = useState<Place | null>(null);
  const shown = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!pending) { setSlow(false); setGoing(null); return; }
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);
  // The new page is on screen: the move's View Transition may take its picture.
  useEffect(() => {
    shown.current?.();
    shown.current = null;
  }, [pathname]);
  const opened = useRef(new Set<string>());
  const goToMatch = useCallback((id: string, address: string, replace: boolean) => {
    // From match to match the history keeps one entry, so Back always closes the window.
    if (match === null || opened.current.has(match)) opened.current.add(id);
    startTransition(() => { if (match === null && !replace) router.push(address, { scroll: false }); else router.replace(address, { scroll: false }); });
  }, [match, router]);
  const move = useCallback((target: string, replace: boolean) => {
    const url = new URL(target, window.location.href);
    const rest = pathAfter(data.base, url.pathname);
    const to = rest === null ? null : parsePath(rest);
    // Only a page of the frame is drawn in it, and the same page with another query is not a move.
    const scope: MoveScope | null = to && isBuilt(to) && url.pathname !== window.location.pathname ? moveScope(here, to) : null;
    const address = `${url.pathname}${url.search}${url.hash}`;
    if (to?.kind === 'match') { goToMatch(to.id, address, replace); return; }
    if (scope !== null && to !== null && staysInTeams(here, to)) {
      setGoing(to);
      startTransition(() => { if (replace) router.replace(address, { scroll: false }); else router.push(address, { scroll: false }); });
      return;
    }
    const push = () => startTransition(() => { if (replace) router.replace(address); else router.push(address); });
    if (!scope) { push(); return; }
    startMove(scope, () => new Promise<void>((resolve) => {
      shown.current = resolve;
      push();
    }));
  }, [data.base, here, router, goToMatch]);
  const go = useCallback((target: string, { replace = false }: { replace?: boolean } = {}) => {
    // The place the visitor is at: what is open over it closes, and nothing else happens.
    if (new URL(target, window.location.href).href === window.location.href && closeLayers()) return;
    moveFromLayers((instead) => move(target, replace || instead));
  }, [move]);
  const openedHere = useCallback((id: string) => opened.current.has(id), []);
  const closeMatch = useCallback((home: string) => {
    if (match !== null && opened.current.has(match)) router.back();
    else startTransition(() => router.replace(home, { scroll: false }));
  }, [match, router]);
  return { go, moving: pending, slow, going, openedHere, closeMatch };
}

/**
 * The place of the address, and the match whose window is open over it. While a match is open, `here`
 * stays the page under it, so the rail, the tabs and the keys keep to that page; a match opened from a
 * link has no page of its own under it yet and is itself the place.
 */
function useHere(base: string, pathname: string): { here: Place; match: string | null } {
  const place = useMemo<Place>(() => {
    const rest = pathAfter(base, pathname);
    return rest === null ? { kind: 'unknown', path: pathname } : parsePath(rest);
  }, [base, pathname]);
  const [page, setPage] = useState(place);
  if (place.kind !== 'match') {
    if (page !== place) setPage(place);
    return { here: place, match: null };
  }
  return { here: page, match: place.id };
}

export function FrameProvider({ data, children }: { data: FrameData; children: React.ReactNode }) {
  const pathname = usePathname() ?? data.base;
  const { here, match } = useHere(data.base, pathname);
  const visitor = useVisitorPlaces(data.tournamentId);
  const model = useMemo(() => navigationModel(here, {
    features: data.features, inlineLogo: !!data.logos.inline, tables: data.tables, visitor: visitor.places,
  }), [here, data, visitor.places]);
  const href = useCallback((place: Place) => hrefOf(data.base, place), [data.base]);
  const { go, moving, slow, going, openedHere, closeMatch } = useMoves(data, here, match, pathname);
  const [tabs, setTabs] = useState<TabRow[] | null>(null);
  const [beside, setBeside] = useState<Beside | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const value = useMemo<FrameContextValue>(() => ({
    data, here, visitor, model, href, go, going, match, openedHere, closeMatch, moving, slow, tabs, setTabs, beside, setBeside, searchOpen, setSearchOpen, keysOpen, setKeysOpen,
  }), [data, here, visitor, model, href, go, going, match, openedHere, closeMatch, moving, slow, tabs, beside, searchOpen, keysOpen]);
  return <FrameContext.Provider value={value}>{children}</FrameContext.Provider>;
}
