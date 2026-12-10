'use client';

// What every screen and design reads: the world, the season at the moment of the picker's state, the
// clock, and the visitor. See README.md for the list.

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ChromeImages } from '@/features/tournaments';
import { useTournament } from '@/context/TournamentContext';
import { momentOf } from './fixtures/momentsOfWorld';
import type { Persona } from './fixtures/persona';
import { useNav } from './nav';
import { samePlace, type Place } from './places';
import { eventIndex } from './season/cut';
import { exists, nearest } from './season/resolve';
import { seasonAt, type Season } from './season/season';
import { headlines, notifications, type Notice, type Story } from './season/stories';
import { dayKey } from './season/time';
import { buildWorld, type World } from './season/world';
import type { Bundle } from './types';

interface Shared { world: World; images: ChromeImages; base: number; startedAt: number }
const SharedContext = createContext<Shared | null>(null);
const SeasonContext = createContext<Season | null>(null);
/** A frozen moment (a scrubbed time line); null: the clock runs. */
const FrozenContext = createContext<number | null>(null);

function useShared(): Shared {
  const s = useContext(SharedContext);
  if (!s) throw new Error('outside the prototype');
  return s;
}

export const useWorld = (): World => useShared().world;
export const useChromeImages = (): ChromeImages => useShared().images;

/** The season at the moment being shown. */
export function useSeason(): Season {
  const s = useContext(SeasonContext);
  if (!s) throw new Error('useSeason outside the prototype');
  return s;
}
/** The season at any other moment (milliseconds); cheap enough for every frame of a scrub. */
export function useSeasonAt(at: number): Season {
  const { world } = useShared();
  const { options } = useSeason();
  return useMemo(() => seasonAt(world, at, options), [world, at, options]);
}

/**
 * The moment being shown, in milliseconds: the state's fixed "now" plus the time since it was
 * opened, again every `step` ms. Frozen inside `<SeasonAt>`. Equal on the server and at first paint.
 */
export function useNow(step = 1000): number {
  const { base, startedAt } = useShared();
  const frozen = useContext(FrozenContext);
  const [now, setNow] = useState(base);
  useEffect(() => {
    if (frozen !== null) return;
    const tick = () => setNow(base + (startedAt ? Date.now() - startedAt : 0));
    tick();
    const timer = window.setInterval(tick, step);
    return () => window.clearInterval(timer);
  }, [base, startedAt, step, frozen]);
  return frozen ?? now;
}

export function usePersona(): Persona {
  const { choice } = useNav();
  const season = useSeason();
  return season.persona(choice.u);
}
/** The team of a signed-in player or captain. */
export const useMyTeam = () => usePersona().team;

export function useHeadlines(): Story[] {
  const season = useSeason();
  return useMemo(() => headlines(season), [season]);
}
export function useNotifications(): Notice[] {
  const season = useSeason();
  const persona = usePersona();
  return useMemo(() => notifications(season, persona), [season, persona]);
}
export const useFeatures = (): Season['has'] => useSeason().has;

/** The theme's heading font as a style; needed only where no `font-logik…` class or heading element is used. */
export function useHeaderFont(): React.CSSProperties {
  const { theme } = useTournament();
  return theme?.headerFont ? { fontFamily: 'var(--tournament-header-font)' } : {};
}
export const useIsLight = (): boolean => useTournament().theme?.themeStyle === 'light';

/** Shows the whole tree below at one fixed moment: for a design that lets the visitor scrub through time. */
export function SeasonAt({ at, children }: { at: number; children: React.ReactNode }) {
  const season = useSeasonAt(at);
  return <FrozenContext.Provider value={at}><SeasonContext.Provider value={season}>{children}</SeasonContext.Provider></FrozenContext.Provider>;
}

function useRunningSeason(world: World, base: number, startedAt: number): Season {
  const { choice } = useNav();
  const { s: state, on } = choice;
  const onKey = on.join(',');
  const [at, setAt] = useState(base);
  useEffect(() => {
    setAt(base);
    const key = (x: number) => `${eventIndex(world.events, x)}|${dayKey(x, world.timeZone)}`;
    let last = key(base);
    const timer = window.setInterval(() => {
      const now = base + (startedAt ? Date.now() - startedAt : 0);
      if (key(now) !== last) { last = key(now); setAt(now); }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [world, base, startedAt]);
  // `at` still belongs to the old state for one render after a change.
  const moment = Math.abs(at - base) < 12 * 3600_000 ? at : base;
  return useMemo(() => seasonAt(world, moment, { state, on: onKey.split(',').filter((x): x is 'pickem' | 'fantasy' => x === 'pickem' || x === 'fantasy') }), [world, moment, state, onKey]);
}

/** When the picker changes what exists, the visitor is taken to the nearest place that still does. */
function useNearestPlace(season: Season): void {
  const nav = useNav();
  const { t, s, u, on } = nav.choice;
  const key = `${t}|${s}|${u}|${on.join()}`;
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    if (season.world.slug !== t) return;
    last.current = key;
    const to: Place = nearest(season, nav.place);
    if (!exists(season, nav.place) && !samePlace(to, nav.place)) nav.go(to, { replace: true });
  }, [key, season, nav, t]);
}

function SeasonProvider({ world, images, children }: { world: World; images: ChromeImages; children: React.ReactNode }) {
  const { choice } = useNav();
  const base = useMemo(() => momentOf(world, choice.s), [world, choice.s]);
  const [startedAt, setStartedAt] = useState(0);
  useEffect(() => { setStartedAt(Date.now()); }, [base]);
  const season = useRunningSeason(world, base, startedAt);
  useNearestPlace(season);
  const shared = useMemo(() => ({ world, images, base, startedAt }), [world, images, base, startedAt]);
  return <SharedContext.Provider value={shared}><SeasonContext.Provider value={season}>{children}</SeasonContext.Provider></SharedContext.Provider>;
}

export function WorldProvider({ bundle, images, children }: { bundle: Bundle; images: ChromeImages; children: React.ReactNode }) {
  const world = useMemo(() => buildWorld(bundle), [bundle]);
  return <SeasonProvider world={world} images={images}>{children}</SeasonProvider>;
}
