'use client';

// What every part of the schedule shares: the tournament, its teams, and opening a match's dialog.
// The dialog is loaded when the first match is opened.

import dynamic from 'next/dynamic';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { DateContext } from '@/platform/format';
import type { Card, Schedule } from '../domain/schedule';

const MatchDialog = dynamic(() => import('./MatchDialog'), { ssr: false });

export interface ScheduleTournament extends DateContext {
  id: string;
  name: string;
}

/** An opened match: its card and the colour its division gives it. */
export interface OpenMatch { card: Card; accent: string | null }

interface ScheduleContextValue {
  tournament: ScheduleTournament;
  teams: Schedule['teams'];
  open: (match: OpenMatch) => void;
}

const ScheduleContext = createContext<ScheduleContextValue | null>(null);

export function useSchedule(): ScheduleContextValue {
  const value = useContext(ScheduleContext);
  if (!value) throw new Error('useSchedule: outside ScheduleProvider');
  return value;
}

export function ScheduleProvider({ tournament, teams, children }: { tournament: ScheduleTournament; teams: Schedule['teams']; children: ReactNode }) {
  const [match, setMatch] = useState<OpenMatch | null>(null);
  // A dialog's close event comes a moment after it closed; a match opened again in that moment (a fast
  // Enter on the card the focus went back to) is a new opening, which that late event must not end.
  const close = useCallback((closed: OpenMatch) => setMatch((current) => (current === closed ? null : current)), []);
  const value = useMemo(() => ({ tournament, teams, open: setMatch }), [tournament, teams]);
  return (
    <ScheduleContext.Provider value={value}>
      {children}
      {match && <MatchDialog key={match.card.id} match={match} onClose={close} />}
    </ScheduleContext.Provider>
  );
}
