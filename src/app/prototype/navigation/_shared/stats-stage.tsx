'use client';

// Lets the live stats pages (src/components/stats-hub, stats-lab) draw the season at its moment.
// They ask /api/stats/dataset for the dataset of a tournament id; here the id is the tournament's
// plus the moment's key, and that one request is answered from memory. Nothing leaves the browser.

import { NextIntlClientProvider, useMessages } from 'next-intl';
import React, { useEffect, useMemo } from 'react';
import { loadStatsModel, LabEmbedded } from '@/components/stats-lab/kit';
import { ADVANCED, OVERVIEW, PAGES } from '@/components/stats-hub/catalog';
import { StatsNavCtx, type StatsNav } from '@/components/stats-hub/nav';
import { HomeNavigationProvider, useHomeNavigation } from '@/context/HomeNavigationContext';
import { TournamentProvider, useTournament } from '@/context/TournamentContext';
import type { StatsDataset } from '@/features/stats';
import { useSeason } from './context';
import { useNav } from './nav';
import type { Place } from './places';
import type { Season } from './season/season';

const ASKED = '/api/stats/dataset?tournamentId=';
const datasets = new Map<string, () => StatsDataset>();

if (typeof window !== 'undefined' && !(window as { __navDataset?: boolean }).__navDataset) {
  (window as { __navDataset?: boolean }).__navDataset = true;
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const at = url.indexOf(ASKED);
    const make = at >= 0 ? datasets.get(decodeURIComponent(url.slice(at + ASKED.length))) : undefined;
    if (!make) return real(input, init);
    // The page only reads `ok` and `json()`; no copy of the dataset is made.
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(make()) } as unknown as Response);
  };
}

const keyOf = (season: Season): string => `${season.world.bundle.id}~${season.cut.key}`;
function offer(season: Season): string {
  const key = keyOf(season);
  if (!datasets.has(key)) datasets.set(key, () => season.dataset);
  return key;
}

/** Gets the model of the moment and the stats pages' code ready while the browser is idle. */
export function StatsPreload() {
  const season = useSeason();
  useEffect(() => {
    const key = offer(season);
    const idle = (fn: () => void, wait: number) => window.setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 3000 }) : fn()), wait);
    const timer = idle(() => { void loadStatsModel(key); }, 250);
    return () => window.clearTimeout(timer);
  }, [season]);
  useEffect(() => {
    let stop = false;
    const timer = window.setTimeout(async () => {
      await Promise.all([import('@/components/stats-hub/Overview'), import('@/components/stats-hub/Advanced')]);
      for (const page of PAGES) { if (stop) return; await page.load().catch(() => undefined); }
    }, 1800);
    return () => { stop = true; window.clearTimeout(timer); };
  }, []);
  return null;
}

/** The hub's own ids are places here. */
export function statsPlace(id: string): Place {
  if (id === OVERVIEW.id) return { kind: 'stats' };
  if (id === ADVANCED.id) return { kind: 'stats-advanced' };
  if (id === 'przygotowanie') return { kind: 'prep' };
  return { kind: 'stats-page', id };
}

/** The live overview opens the card game through the home page's sections; here it is a place. */
function CardsDoor({ children }: { children: React.ReactNode }) {
  const { registerGoToSection } = useHomeNavigation();
  const { go } = useNav();
  useEffect(() => {
    registerGoToSection(() => go({ kind: 'cards' }));
    return () => registerGoToSection(null);
  }, [registerGoToSection, go]);
  return <>{children}</>;
}

/** Everything a live stats page needs around it. */
export function StatsStage({ view, children }: { view: string; children: React.ReactNode }) {
  const season = useSeason();
  const { tournament } = useTournament();
  const { go, up } = useNav();
  const messages = useMessages();
  const key = offer(season);
  const config = useMemo(() => (tournament ? { ...tournament, id: key, slug: `${tournament.slug}-moment` } : null), [tournament, key]);
  const nav = useMemo<StatsNav>(() => ({ view, go: (id) => go(statsPlace(id)), back: () => { up(); } }), [view, go, up]);
  return (
    <TournamentProvider tournament={config}>
      <HomeNavigationProvider>
        <NextIntlClientProvider locale="pl" messages={messages}>
          <StatsNavCtx.Provider value={nav}>
            <LabEmbedded.Provider value>
              <CardsDoor key={key}>{children}</CardsDoor>
            </LabEmbedded.Provider>
          </StatsNavCtx.Provider>
        </NextIntlClientProvider>
      </HomeNavigationProvider>
    </TournamentProvider>
  );
}
