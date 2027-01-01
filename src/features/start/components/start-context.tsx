'use client';

// What every part of Start shares: the page's data (from the server), its teams by id, who is looking, and
// the moment as the visitor's clock and the live state make it. The clock starts after the page is shown,
// so the first paint is the server's own.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useFrame, useLive } from '@/features/site/frame';
import { momentNow, type Moment } from '../domain/moment';
import type { StartPage } from '../domain/page';
import type { StartTeam } from '../domain/teams';

interface StartContextValue {
  page: StartPage;
  teamOf: (id: string | null | undefined) => StartTeam | null;
  /** The visitor's own team, once it is known. */
  mine: StartTeam | null;
  moment: Moment | null;
  /** The hour, minute by minute; null in the first paint. */
  now: number | null;
}

const StartContext = createContext<StartContextValue | null>(null);

export function useStart(): StartContextValue {
  const value = useContext(StartContext);
  if (!value) throw new Error('useStart: outside Start');
  return value;
}

export function useNow(every: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(id);
  }, [every]);
  return now;
}

export function StartProvider({ page, children }: { page: StartPage; children: ReactNode }) {
  const { visitor } = useFrame();
  const live = useLive();
  const now = useNow(15_000);
  const teams = useMemo(() => new Map(page.teams.map((t) => [t.id, t])), [page.teams]);
  const team = visitor.places.team?.id ?? null;
  const value = useMemo<StartContextValue>(() => ({
    page, now, teamOf: (id) => (id ? teams.get(id) ?? null : null), mine: team ? teams.get(team) ?? null : null, moment: momentNow(page.moments, { now, team, live }),
  }), [page, now, teams, team, live]);
  return <StartContext.Provider value={value}>{children}</StartContext.Provider>;
}
