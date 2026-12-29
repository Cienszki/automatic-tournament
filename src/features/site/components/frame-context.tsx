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
import { moveScope, startMove, type MoveScope } from './motion';
import { useVisitorPlaces, type VisitorView } from './use-visitor';

/** One row of folder tabs: its name for a screen reader, and its tabs. */
export interface TabRow {
  label: string;
  tabs: { key: string; place: Place; label: string; group?: string; dot?: boolean }[];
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
  /** Moves to an address: a page of the frame through "Mgła", any other page as Next moves. */
  go: (href: string, options?: { replace?: boolean }) => void;
  /** The place a move inside Drużyny is on its way to: its band shows it before its page is here. */
  going: Place | null;
  /** A move asked for more than 150 ms ago and not shown yet: the 2 px line. */
  slow: boolean;
  tabs: TabRow[] | null;
  setTabs: (rows: TabRow[] | null) => void;
  beside: Beside | null;
  setBeside: (beside: Beside | null) => void;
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

const TEAM_KINDS: readonly PlaceKind[] = ['teams', 'team', 'player'];
/** A move inside Drużyny: its band stays and moves by itself ("Herb"), so the page is neither blurred nor scrolled. */
export const staysInTeams = (from: Place, to: Place): boolean => TEAM_KINDS.includes(from.kind) && TEAM_KINDS.includes(to.kind);

/**
 * Moves, and the 2 px line: Next's navigation runs inside a React transition, so the line shows only
 * while the new page really is on its way (`isPending`) and longer than 150 ms, and goes the moment it
 * is shown, whatever changed in the address (the path, or only the query).
 */
function useMoves(data: FrameData, here: Place, pathname: string) {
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
  const go = useCallback((target: string, { replace = false }: { replace?: boolean } = {}) => {
    const url = new URL(target, window.location.href);
    const rest = pathAfter(data.base, url.pathname);
    const to = rest === null ? null : parsePath(rest);
    // Only a page of the frame is drawn in it, and the same page with another query is not a move.
    const scope: MoveScope | null = to && isBuilt(to) && url.pathname !== window.location.pathname ? moveScope(here, to) : null;
    const address = `${url.pathname}${url.search}${url.hash}`;
    const inTeams = scope !== null && to !== null && staysInTeams(here, to);
    if (inTeams) {
      setGoing(to);
      startTransition(() => { if (replace) router.replace(address, { scroll: false }); else router.push(address, { scroll: false }); });
      return;
    }
    const push = () => startTransition(() => router.push(address));
    if (!scope) { push(); return; }
    startMove(scope, () => new Promise<void>((resolve) => {
      shown.current = resolve;
      push();
    }));
  }, [data.base, here, router]);
  return { go, slow, going };
}

export function FrameProvider({ data, children }: { data: FrameData; children: React.ReactNode }) {
  const pathname = usePathname() ?? data.base;
  const here = useMemo<Place>(() => {
    const rest = pathAfter(data.base, pathname);
    return rest === null ? { kind: 'unknown', path: pathname } : parsePath(rest);
  }, [data.base, pathname]);
  const visitor = useVisitorPlaces(data.tournamentId);
  const model = useMemo(() => navigationModel(here, {
    features: data.features, inlineLogo: !!data.logos.inline, tables: data.tables, visitor: visitor.places,
  }), [here, data, visitor.places]);
  const href = useCallback((place: Place) => hrefOf(data.base, place), [data.base]);
  const { go, slow, going } = useMoves(data, here, pathname);
  const [tabs, setTabs] = useState<TabRow[] | null>(null);
  const [beside, setBeside] = useState<Beside | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const value = useMemo<FrameContextValue>(() => ({
    data, here, visitor, model, href, go, slow, going, tabs, setTabs, beside, setBeside, searchOpen, setSearchOpen,
  }), [data, here, visitor, model, href, go, slow, going, tabs, beside, searchOpen]);
  return <FrameContext.Provider value={value}>{children}</FrameContext.Provider>;
}
