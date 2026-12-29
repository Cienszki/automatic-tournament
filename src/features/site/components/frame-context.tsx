'use client';

// What every part of the frame shares: the tournament's frame data (from the server), the place of
// the address, who is looking (asked for after the page is shown), the navigation model, the page's
// folder tabs, search, and moving. The layout that holds it stays mounted across moves (Next's
// client navigation), so none of this is read again on a move.

import { usePathname, useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { navigationModel, type NavigationModel } from '../domain/navigation';
import { parsePath, type Place } from '../domain/places';
import { hrefOf, isBuilt } from '../domain/redirects';
import type { FrameData } from '../frame-data';
import { moveScope, startMove, type MoveScope } from './motion';
import { useVisitorPlaces, type VisitorView } from './use-visitor';

/** One row of folder tabs: its name for a screen reader, and its tabs. */
export interface TabRow {
  label: string;
  tabs: { key: string; place: Place; label: string; group?: string; dot?: boolean }[];
}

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
  /** The match whose window is open over the page (its address), or null. */
  match: string | null;
  /** Whether that window was opened from the page under it: then closing it goes back there. */
  openedHere: (match: string) => boolean;
  /** Closes the window: back to the page it was opened from, or to `home` when a link opened it. */
  closeMatch: (home: string) => void;
  /** A move asked for more than 150 ms ago and not shown yet: the 2 px line. */
  slow: boolean;
  tabs: TabRow[] | null;
  setTabs: (rows: TabRow[] | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean | ((open: boolean) => boolean)) => void;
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

/**
 * Moves, and the 2 px line: Next's navigation runs inside a React transition, so the line shows only
 * while the new page really is on its way (`isPending`) and longer than 150 ms, and goes the moment it
 * is shown, whatever changed in the address (the path, or only the query).
 */
function useMoves(data: FrameData, here: Place, match: string | null, pathname: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [slow, setSlow] = useState(false);
  const shown = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!pending) { setSlow(false); return; }
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [pending]);
  // The new page is on screen: the move's View Transition may take its picture.
  useEffect(() => {
    shown.current?.();
    shown.current = null;
  }, [pathname]);
  const opened = useRef(new Set<string>());
  const goToMatch = useCallback((id: string, address: string) => {
    // From match to match the history keeps one entry, so Back always closes the window.
    if (match === null || opened.current.has(match)) opened.current.add(id);
    startTransition(() => { if (match === null) router.push(address, { scroll: false }); else router.replace(address, { scroll: false }); });
  }, [match, router]);
  const go = useCallback((target: string, { replace = false }: { replace?: boolean } = {}) => {
    const url = new URL(target, window.location.href);
    const rest = pathAfter(data.base, url.pathname);
    const to = rest === null ? null : parsePath(rest);
    // Only a page of the frame is drawn in it, and the same page with another query is not a move.
    const scope: MoveScope | null = to && isBuilt(to) && url.pathname !== window.location.pathname ? moveScope(here, to) : null;
    const address = `${url.pathname}${url.search}${url.hash}`;
    if (to?.kind === 'match') { goToMatch(to.id, address); return; }
    const push = () => startTransition(() => { if (replace) router.replace(address); else router.push(address); });
    if (!scope) { push(); return; }
    startMove(scope, () => new Promise<void>((resolve) => {
      shown.current = resolve;
      push();
    }));
  }, [data.base, here, router, goToMatch]);
  const openedHere = useCallback((id: string) => opened.current.has(id), []);
  const closeMatch = useCallback((home: string) => {
    if (match !== null && opened.current.has(match)) router.back();
    else startTransition(() => router.replace(home, { scroll: false }));
  }, [match, router]);
  return { go, slow, openedHere, closeMatch };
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
    features: data.features, inlineLogo: !!data.logos.inline, tables: data.tables, swiss: data.swiss, visitor: visitor.places,
  }), [here, data, visitor.places]);
  const href = useCallback((place: Place) => hrefOf(data.base, place), [data.base]);
  const { go, slow, openedHere, closeMatch } = useMoves(data, here, match, pathname);
  const [tabs, setTabs] = useState<TabRow[] | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const value = useMemo<FrameContextValue>(() => ({
    data, here, visitor, model, href, go, match, openedHere, closeMatch, slow, tabs, setTabs, searchOpen, setSearchOpen,
  }), [data, here, visitor, model, href, go, match, openedHere, closeMatch, slow, tabs, searchOpen]);
  return <FrameContext.Provider value={value}>{children}</FrameContext.Provider>;
}
