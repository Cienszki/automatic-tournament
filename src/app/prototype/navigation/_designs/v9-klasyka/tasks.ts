'use client';

// What a team's members have to do, each with its deadline and whether it is done. The captain: during
// sign-ups confirm the squad; in the season confirm the last result, answer the rival's proposed time,
// choose the line-up for the next match (or round), and give the week's availability. A player: their
// own availability. Kept in this browser; read by Moja drużyna's desk and by the dot on its word.

import { usePersona, useSeason } from '../../_shared/context';
import type { Persona } from '../../_shared/fixtures/persona';
import { timeConfirmed } from '../../_shared/fixtures/myteam';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { DAY, HOUR } from '../../_shared/season/time';
import { useSharedKept } from './kept';

export type TaskId = 'squad' | 'result' | 'time' | 'roster' | 'availability';

export interface Task {
  id: TaskId;
  /** The match it is about; null for the squad, the availability, and a round not paired yet. */
  match: SeasonMatch | null;
  /** The round the line-up is for when its pairs are not known yet. */
  round?: string;
  /** Null when there is no time yet. */
  due: number | null;
  done: boolean;
}

export interface Tasks {
  list: Task[];
  /** The five players chosen for the match; null until the captain confirms them. */
  lineup: string[] | null;
  setLineup: (ids: string[] | null) => void;
  setAvailability: (done: boolean) => void;
  confirmTime: () => void;
  confirmResult: () => void;
  confirmSquad: () => void;
  open: number;
}

/** What the browser keeps about the tasks. */
export interface TaskState { lineup: string[] | null; available: boolean; time?: boolean; result?: boolean; squad?: boolean }

/** The team's next match, upcoming with both teams known. */
export function taskMatch(season: Season, persona: Persona): SeasonMatch | null {
  const next = persona.team && season.drawn ? season.nextOf(persona.team.id) : null;
  return next?.status === 'upcoming' && next.a && next.b ? next : null;
}

/** The team's last match, while its result can still be confirmed (a day after it ended). */
export function resultMatch(season: Season, persona: Persona): SeasonMatch | null {
  const last = persona.team && season.drawn ? season.lastOf(persona.team.id) : null;
  return last && season.now - last.end < DAY ? last : null;
}

/** The next Swiss round when its pairs are drawn only after the current one ends (no time yet). */
function nextRound(season: Season): { label: string; start: number | null } | null {
  const u = season.units.find((x) => x.pending !== undefined && (x.start === null || x.start > season.now));
  return u ? { label: u.label, start: u.start } : null;
}

/** The end of the current week (Sunday, 20:00): when the week's availability is due without a match. */
const weekEnd = (now: number) => {
  const day = Math.floor(now / DAY) * DAY;
  const weekday = (new Date(day).getUTCDay() + 6) % 7; // Monday 0
  return day + (6 - weekday) * DAY + 19 * HOUR;
};

/** The tasks at this moment, from what the browser keeps. */
export function tasksOf(season: Season, persona: Persona, state: TaskState): Task[] {
  const team = persona.team;
  if (!team) return [];
  const captain = persona.isCaptain;
  if (!season.drawn) {
    return captain && season.registrationOpen ? [{ id: 'squad', match: null, due: season.registration.closes, done: !!state.squad }] : [];
  }
  if (season.phase === 'over' && !season.matchesOf(team.id).some((m) => m.status !== 'done')) return [];
  const list: Task[] = [];
  const last = resultMatch(season, persona);
  if (captain && last) list.push({ id: 'result', match: last, due: last.end + DAY, done: !!state.result });
  const next = taskMatch(season, persona);
  if (captain && next && next.at !== null && !timeConfirmed(next, season.now)) list.push({ id: 'time', match: next, due: next.at - 2 * DAY, done: !!state.time });
  if (captain && next) list.push({ id: 'roster', match: next, due: next.at === null ? null : next.at - HOUR, done: state.lineup !== null });
  else if (captain && !next && season.nextOf(team.id)?.status !== 'live') {
    const round = nextRound(season);
    if (round) list.push({ id: 'roster', match: null, round: round.label, due: round.start === null ? null : round.start - HOUR, done: state.lineup !== null });
  }
  const due = next?.at != null ? Math.max(season.now + 6 * HOUR, next.at - 2 * DAY) : weekEnd(season.now);
  list.push({ id: 'availability', match: next, due, done: state.available });
  return list;
}

export function useTasks(): Tasks {
  const season = useSeason();
  const persona = usePersona();
  const next = taskMatch(season, persona);
  const last = resultMatch(season, persona);
  const key = `v9-task:${season.world.slug}:${next?.id ?? 'none'}`;
  const [lineup, setLineup] = useSharedKept<string[] | null>(`${key}:roster`, null);
  const [available, setAvailability] = useSharedKept<boolean>(`${key}:availability`, false);
  const [time, setTime] = useSharedKept<boolean>(`${key}:time`, false);
  const [result, setResult] = useSharedKept<boolean>(`v9-task:${season.world.slug}:${last?.id ?? 'none'}:result`, false);
  const [squad, setSquad] = useSharedKept<boolean>(`v9-task:${season.world.slug}:squad`, false);
  const list = tasksOf(season, persona, { lineup, available, time, result, squad });
  return {
    list, lineup, setLineup, setAvailability,
    confirmTime: () => setTime(true), confirmResult: () => setResult(true), confirmSquad: () => setSquad(true),
    open: list.filter((x) => !x.done).length,
  };
}
