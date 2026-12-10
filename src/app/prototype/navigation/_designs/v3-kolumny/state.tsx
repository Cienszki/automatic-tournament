'use client';

// The row of columns as state: read from the address, changed by opening, closing and pinning, and
// a router of its own for every column, so that the shared screens' links open beside them.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSeason } from '../../_shared/context';
import { NavScope, useNav, type Nav } from '../../_shared/nav';
import { BASE, parsePath, samePlace, type Place } from '../../_shared/places';
import { canonical, exists } from '../../_shared/season/resolve';
import { close, decode, encode, familyOf, open, togglePin, type Trail } from './trail';

export interface Columns {
  trail: Trail;
  /** A column unfolded by the visitor, shown even if older. */
  focus: number | null;
  setFocus: (i: number | null) => void;
  /** Grows when a column is only brought into view: a key for its flash. */
  flash: { index: number; n: number };
  openFrom: (from: number, to: Place, keep?: boolean, replace?: boolean) => void;
  hrefFrom: (from: number, to: Place) => string;
  closeAt: (i: number) => void;
  pinAt: (i: number) => void;
  /** The trail cut after column i (a spine's own address). */
  hrefOfColumn: (i: number) => string;
  /** Goes back to column i, closing everything to its right. */
  cutAt: (i: number) => void;
}

const Ctx = createContext<Columns | null>(null);
export function useColumns(): Columns {
  const c = useContext(Ctx);
  if (!c) throw new Error('useColumns outside Kolumny');
  return c;
}

export function ColumnsProvider({ children }: { children: React.ReactNode }) {
  const nav = useNav();
  const season = useSeason();
  const unitOf = useCallback((id: string) => { const m = season.match(id); return m ? season.unitOf(m)?.key ?? null : null; }, [season]);
  const valid = useCallback((p: Place) => exists(season, p) && p.kind !== 'caster' && p.kind !== 'card-game', [season]);
  const param = nav.query('trail');
  const here = useMemo(() => canonical(season, nav.place), [season, nav.place]);
  const trail = useMemo(() => decode(param, here, valid, unitOf), [param, here, valid, unitOf]);
  const [focus, setFocus] = useState<number | null>(null);
  const [flash, setFlash] = useState({ index: -1, n: 0 });
  useEffect(() => { setFocus(null); }, [nav.moves]);

  const latest = useRef(trail);
  latest.current = trail;

  const urlOf = useCallback((next: Trail) => nav.href(next.places[next.places.length - 1], { query: { trail: encode(next, unitOf) } }), [nav, unitOf]);
  const move = useCallback((next: Trail, replace?: boolean) => {
    const last = next.places[next.places.length - 1];
    const q = encode(next, unitOf);
    if (samePlace(last, nav.place)) nav.setQuery({ trail: q }, { push: !replace });
    else nav.go(last, { query: { trail: q }, replace });
  }, [nav, unitOf]);

  const value = useMemo<Columns>(() => ({
    trail, focus, setFocus, flash,
    openFrom: (from, to, keep, replace) => {
      const target = canonical(season, to);
      const r = open(latest.current, from, target, keep, unitOf);
      if (r.kind === 'focus') { setFocus(r.index); setFlash((f) => ({ index: r.index, n: f.n + 1 })); return; }
      move(r.trail, replace);
    },
    hrefFrom: (from, to) => { const r = open(trail, from, canonical(season, to), false, unitOf); return r.kind === 'move' ? urlOf(r.trail) : urlOf({ places: trail.places.slice(0, r.index + 1), pins: trail.pins.slice(0, r.index + 1) }); },
    closeAt: (i) => move(close(latest.current, i)),
    pinAt: (i) => move(togglePin(latest.current, i), true),
    cutAt: (i) => move({ places: latest.current.places.slice(0, i + 1), pins: latest.current.pins.slice(0, i + 1) }),
    hrefOfColumn: (i) => urlOf({ places: trail.places.slice(0, i + 1), pins: trail.pins.slice(0, i + 1) }),
  }), [trail, focus, flash, season, unitOf, move, urlOf]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The place a link in a column leads to, read from its address. */
export function placeOfHref(href: string): Place | null {
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith(BASE)) return null;
    return parsePath(url.pathname);
  } catch { return null; }
}

/**
 * Column `index`'s own router: its links open to its right (Shift keeps what is there), Escape in
 * it closes it, and the link to the column on its right is marked as current.
 */
export function ColumnScope({ index, children }: { index: number; children: React.ReactNode }) {
  const c = useColumns();
  const { places } = c.trail;
  const own = places[index];
  const right = places[index + 1] ?? null;
  const shift = useRef(false);
  const over = useMemo<Partial<Nav>>(() => ({
    place: own,
    go: (to, options) => c.openFrom(index, to, shift.current, options?.replace),
    href: (to) => c.hrefFrom(index, to),
    up: () => { c.closeAt(index); return true; },
    isCurrent: (to) => (right ? samePlace(to, right) || (familyOf(to) === familyOf(right) && to.kind !== 'team' && to.kind !== 'player' && to.kind !== 'match') : false) || samePlace(to, own),
  }), [c, index, own, right]);
  return (
    <NavScope over={over}>
      <div className="contents"
        onPointerDownCapture={(e) => { shift.current = e.shiftKey; }}
        onKeyDownCapture={(e) => { shift.current = e.shiftKey; }}
        onClickCapture={(e) => {
          shift.current = e.shiftKey;
          if (!e.shiftKey || e.button !== 0) return;
          const a = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
          const to = a ? placeOfHref(a.href) : null;
          if (!to) return;
          e.preventDefault();
          e.stopPropagation();
          c.openFrom(index, to, true);
        }}>
        {children}
      </div>
    </NavScope>
  );
}
