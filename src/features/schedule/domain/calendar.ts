// The season's calendar, which Terminarz shows before the draw: the end of sign-ups, the draw and
// the stages in order, with the dates the organizer gave and what each stage is. Only stored facts:
// a stage has no date of its own yet, so the first says when the tournament starts and the last when
// it ends. Which entry is current follows from the tournament's status, not from a clock. Pure.

import type { StageRow } from './rows';

export interface CalendarInput {
  status: string;
  registrationClosesAt: string | null;
  startsAt: string | null;
  endsAt: string | null;
  stages: readonly StageRow[];
  groups: number;
  /** The teams signed up, without the rejected ones. */
  teams: number;
}

export type EntryState = 'done' | 'now' | 'next';
interface Entry { id: string; state: EntryState }
export type CalendarEntry = Entry & (
  | { kind: 'registration'; closes: number | null; teams: number }
  | { kind: 'draw'; swiss: boolean; groups: number }
  | { kind: 'stage'; name: string; bestOf: number; rounds: number | null; groups: number | null; from: number | null; until: number | null }
);

const ms = (iso: string | null) => (iso ? Date.parse(iso) : null);

export function seasonCalendar({ status, registrationClosesAt, startsAt, endsAt, stages, groups, teams }: CalendarInput): CalendarEntry[] {
  const open = status === 'registration';
  const ordered = [...stages].sort((a, b) => a.position - b.position);
  return [
    { id: 'registration', kind: 'registration', state: open ? 'now' : 'done', closes: ms(registrationClosesAt), teams },
    { id: 'draw', kind: 'draw', state: open ? 'next' : 'now', swiss: ordered[0]?.kind === 'swiss', groups },
    ...ordered.map((s, i): CalendarEntry => ({
      id: s.id, kind: 'stage', state: 'next', name: s.name, bestOf: s.bestOf, rounds: s.kind === 'swiss' ? s.plannedRounds : null,
      groups: s.kind === 'round_robin' && groups > 1 ? groups : null, from: i === 0 ? ms(startsAt) : null, until: i === ordered.length - 1 ? ms(endsAt) : null,
    })),
  ];
}
