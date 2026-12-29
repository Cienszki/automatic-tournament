'use client';

// The prototype's router. The address is the state: a place in the path, the picker's choice
// (v, t, s, u, on, fx, phone) in the query, and whatever a design keeps there itself. A move is
// history.pushState, which Next 15 follows without asking the server; back, forward, refresh and a
// shared link therefore work for every place. Only another tournament is a request (another bundle).

import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BASE, depthOf, parentOf, parsePath, pathOf, samePlace, type Place } from './places';
import { choiceOf, queryOf } from './choice';
import type { Choice } from './types';

/** How the last move went: into something, out of it, sideways, through time, or by the browser's own buttons. */
export type Direction = 'first' | 'deeper' | 'up' | 'across' | 'back' | 'forward';

export interface GoOptions {
  replace?: boolean;
  /** A design's own query parameters for the new place; those of the old place are dropped. */
  query?: Record<string, string | null>;
  /** Keep the old place's own parameters too. */
  keepQuery?: boolean;
}

export interface Nav {
  place: Place;
  choice: Choice;
  /** The place before this one in this visit, and how we got here. */
  previous: Place | null;
  direction: Direction;
  /** Grows by one with every move: a key for transitions. */
  moves: number;
  go: (place: Place, options?: GoOptions) => void;
  href: (place: Place, options?: Pick<GoOptions, 'query' | 'keepQuery'>) => string;
  back: () => void;
  forward: () => void;
  /** One level up (what Escape does). False on Start. */
  up: () => boolean;
  /** A design's own query parameter. */
  query: (key: string) => string | null;
  /** Sets own parameters (null removes one) without leaving the place; `push` makes a history entry. */
  setQuery: (values: Record<string, string | null>, options?: { push?: boolean }) => void;
  /** Changes the picker's choice and keeps the place (or the nearest that exists), or goes to `to`. */
  choose: (change: Partial<Choice>, to?: Place) => void;
  /** Whether a link to this place is marked as the current one; `samePlace(place, to)` when absent. */
  isCurrent?: (to: Place) => boolean;
}

const NavContext = createContext<Nav | null>(null);
export function useNav(): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav outside the prototype');
  return nav;
}

// Every parameter of the picker's choice (choice.ts); the rest of the query is a design's own.
// `flow` (the removed pages one under another) stays here, so an old address loses it on the next move.
const RESERVED = ['v', 't', 's', 'u', 'on', 'fx', 'phone', 'flow'];
interface Here { path: string; search: string }
interface State { here: Here; previous: Place | null; direction: Direction; moves: number }

const INDEX = 'navIndex';
const historyIndex = (): number => Number((window.history.state as Record<string, unknown> | null)?.[INDEX] ?? 0);

function ownQuery(search: string): URLSearchParams {
  const q = new URLSearchParams(search);
  RESERVED.forEach((k) => q.delete(k));
  return q;
}

/** The picker's version switches (`useVariant`, picker.tsx): `x-…` stays in the address from page to page. */
const variantsOf = (search: string): URLSearchParams => new URLSearchParams([...ownQuery(search)].filter(([k]) => k.startsWith('x-')));

function directionOf(from: Place, to: Place): Direction {
  if (samePlace(from, to)) return 'across';
  const a = depthOf(from);
  const b = depthOf(to);
  return b > a ? 'deeper' : b < a ? 'up' : 'across';
}

export function NavProvider({ path, search, slug, children }: { path: string; search: string; /** The tournament whose bundle is loaded. */ slug: string; children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ here: { path, search }, previous: null, direction: 'first', moves: 0 });
  const index = useRef(0);

  const loaded = useRef(slug);
  loaded.current = slug;

  // The browser's buttons. An entry of another tournament waits until the server has sent its bundle.
  useEffect(() => {
    index.current = historyIndex();
    let timer = 0;
    const onPop = () => {
      const next = historyIndex();
      const here = { path: window.location.pathname, search: window.location.search };
      const direction: Direction = next < index.current ? 'back' : 'forward';
      index.current = next;
      if (choiceOf(new URLSearchParams(here.search)).t !== loaded.current) {
        timer = window.setTimeout(() => { if (choiceOf(new URLSearchParams(window.location.search)).t !== loaded.current) window.location.reload(); }, 2500);
        return;
      }
      setState((s) => ({ here, previous: parsePath(s.here.path), direction, moves: s.moves + 1 }));
    };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); window.clearTimeout(timer); };
  }, []);

  // Another tournament's bundle has arrived: follow the address.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const here = { path: window.location.pathname, search: window.location.search };
    index.current = historyIndex();
    setState((s) => ({ here, previous: parsePath(s.here.path), direction: 'across', moves: s.moves + 1 }));
  }, [slug]);

  const { here } = state;
  const place = useMemo(() => parsePath(here.path), [here.path]);
  const choice = useMemo(() => choiceOf(new URLSearchParams(here.search)), [here.search]);

  const urlOf = useCallback((to: Place, picked: Choice, own: URLSearchParams | null) => {
    const q = queryOf(picked);
    own?.forEach((value, key) => q.set(key, value));
    return `${BASE}${pathOf(to)}?${q.toString()}`;
  }, []);

  const move = useCallback((url: string, replace: boolean, to: Place | null) => {
    const [p, q] = url.split('?');
    const next = replace ? index.current : index.current + 1;
    index.current = next;
    window.history[replace ? 'replaceState' : 'pushState']({ [INDEX]: next }, '', url);
    setState((s) => {
      const from = parsePath(s.here.path);
      return { here: { path: p, search: q ? `?${q}` : '' }, previous: to ? from : s.previous, direction: to ? directionOf(from, to) : s.direction, moves: to ? s.moves + 1 : s.moves };
    });
  }, []);

  const own = useCallback((options?: Pick<GoOptions, 'query' | 'keepQuery'>) => {
    const q = options?.keepQuery ? ownQuery(here.search) : variantsOf(here.search);
    for (const [k, v] of Object.entries(options?.query ?? {})) if (v === null) q.delete(k); else q.set(k, v);
    return q;
  }, [here.search]);

  const nav = useMemo<Nav>(() => {
    const href: Nav['href'] = (to, options) => urlOf(to, choice, own(options));
    const go: Nav['go'] = (to, options) => {
      const url = href(to, options);
      if (url === `${here.path}${here.search}`) return;
      move(url, options?.replace ?? false, to);
    };
    const choose: Nav['choose'] = (change, to) => {
      const picked = { ...choice, ...change };
      const url = urlOf(to ?? place, picked, !to ? ownQuery(here.search) : variantsOf(here.search));
      if (picked.t !== choice.t) router.push(url);
      else move(url, !to, to ?? null);
    };
    return {
      place, choice, previous: state.previous, direction: state.direction, moves: state.moves, go, href, choose,
      back: () => window.history.back(), forward: () => window.history.forward(),
      up: () => { const p = parentOf(place); if (p) go(p); return p !== null; },
      query: (key) => ownQuery(here.search).get(key),
      setQuery: (values, options) => {
        const url = urlOf(place, choice, own({ query: values, keepQuery: true }));
        if (url !== `${here.path}${here.search}`) move(url, !options?.push, null);
      },
    };
  }, [place, choice, state.previous, state.direction, state.moves, here, own, urlOf, move, router]);

  return <NavContext.Provider value={nav}>{children}</NavContext.Provider>;
}

/**
 * Gives a part of the page its own way of moving: everything below it (links, screens) sees `over`
 * merged into the router. A design that opens places beside each other (columns, panels) uses it so
 * that the shared screens' links open where the design wants them.
 */
export function NavScope({ over, children }: { over: Partial<Nav>; children: React.ReactNode }) {
  const nav = useNav();
  const value = useMemo(() => ({ ...nav, ...over }), [nav, over]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: Place; query?: GoOptions['query']; replace?: boolean };

/** A real link to a place: middle click, modified click and "copy link" work; a plain click moves without a request. */
export const PlaceLink = React.forwardRef<HTMLAnchorElement, LinkProps>(function PlaceLink({ to, query, replace, onClick, ...rest }, ref) {
  const nav = useNav();
  const current = nav.isCurrent ? nav.isCurrent(to) : samePlace(nav.place, to);
  return (
    <a ref={ref} href={nav.href(to, { query })} aria-current={current ? 'page' : undefined} {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        nav.go(to, { query, replace });
      }} />
  );
});

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Escape goes one level up, unless something on the page used it first (a menu, a window, a field). */
export function useEscapeUp(enabled = true): void {
  const nav = useNav();
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || typing(e.target)) return;
      if (nav.up()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav, enabled]);
}

export interface Shortcut {
  /** One key as KeyboardEvent.key gives it ("g", "1", "ArrowLeft"), or two in a row ("g t"). */
  keys: string;
  /** In Polish, for the "?" sheet. */
  label: string;
  run: () => void;
  /** Not listed in the sheet. */
  hidden?: boolean;
}
interface ShortcutRegistry { register: (list: readonly Shortcut[]) => () => void; list: readonly Shortcut[]; open: boolean; setOpen: (open: boolean) => void }
const ShortcutContext = createContext<ShortcutRegistry | null>(null);

/** Holds every registered shortcut and listens once. The sheet itself is `<ShortcutSheet>` (pieces). */
export function ShortcutProvider({ children }: { children: React.ReactNode }) {
  const [groups, setGroups] = useState<readonly (readonly Shortcut[])[]>([]);
  const [open, setOpen] = useState(false);
  const register = useCallback((list: readonly Shortcut[]) => {
    setGroups((g) => [...g, list]);
    return () => setGroups((g) => g.filter((x) => x !== list));
  }, []);
  const list = useMemo(() => groups.flat(), [groups]);
  const latest = useRef(list);
  useLayoutEffect(() => { latest.current = list; }, [list]);

  useEffect(() => {
    let pending = '';
    let timer = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.key === '?' && latest.current.some((s) => !s.hidden)) { e.preventDefault(); setOpen((o) => !o); return; }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const hit = latest.current.find((s) => s.keys === `${pending} ${key}`) ?? latest.current.find((s) => s.keys === key);
      window.clearTimeout(timer);
      pending = '';
      if (hit) { e.preventDefault(); hit.run(); return; }
      if (latest.current.some((s) => s.keys.startsWith(`${key} `))) { pending = key; timer = window.setTimeout(() => { pending = ''; }, 900); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); window.clearTimeout(timer); };
  }, []);

  const value = useMemo(() => ({ register, list, open, setOpen }), [register, list, open]);
  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}
export function useShortcutSheet(): Pick<ShortcutRegistry, 'list' | 'open' | 'setOpen'> {
  const ctx = useContext(ShortcutContext);
  if (!ctx) throw new Error('useShortcutSheet outside the prototype');
  return ctx;
}

/** Registers a design's shortcuts while it is mounted. Memoise the list, or pass its dependencies. */
export function useShortcuts(list: readonly Shortcut[], deps: React.DependencyList = []): void {
  const ctx = useContext(ShortcutContext);
  const latest = useRef(list);
  latest.current = list;
  const register = ctx?.register;
  const keys = list.map((s) => `${s.keys}=${s.label}`).join('|');
  useEffect(() => {
    if (!register) return;
    const stable = latest.current.map((s, i) => ({ ...s, run: () => latest.current[i]?.run() }));
    return register(stable);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the list is read through a ref; a changed key or label registers again
  }, [register, keys, ...deps]);
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => setReduced(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return reduced;
}

/**
 * After a move, puts the focus on the first `[data-screen-title]` inside the returned ref's element,
 * so that a keyboard or a screen reader continues in the new screen. Nothing happens on the first
 * view, nor when a design kept the focus in something it opened itself.
 */
export function useFocusOnMove<T extends HTMLElement>(): React.RefObject<T> {
  const ref = useRef<T>(null);
  const { moves } = useNav();
  useEffect(() => {
    if (moves === 0) return;
    const frame = requestAnimationFrame(() => {
      const root = ref.current;
      const active = document.activeElement;
      if (!root || (active && active !== document.body && root.contains(active) && typing(active))) return;
      const title = root.querySelector<HTMLElement>('[data-screen-title]');
      title?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [moves]);
  return ref;
}
