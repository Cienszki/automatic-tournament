'use client';

// A captain's tasks before the next match: the line-up and the availability, each with its deadline
// and whether it is done. Kept in this browser; read by Moja drużyna and by the dot on its word.

import { usePersona, useSeason } from '../../_shared/context';
import type { SeasonMatch } from '../../_shared/season/season';
import { DAY, HOUR } from '../../_shared/season/time';
import { useSharedKept } from './kept';

export interface Task {
  id: 'roster' | 'availability';
  match: SeasonMatch;
  /** Null when the match has no time yet. */
  due: number | null;
  done: boolean;
}

export interface Tasks {
  list: Task[];
  /** The five players chosen for the match; null until the captain confirms them. */
  lineup: string[] | null;
  setLineup: (ids: string[] | null) => void;
  setAvailability: (done: boolean) => void;
  open: number;
}

export function useTasks(): Tasks {
  const season = useSeason();
  const persona = usePersona();
  const next = persona.isCaptain && persona.team && season.drawn ? season.nextOf(persona.team.id) : null;
  const match = next?.status === 'upcoming' && next.a && next.b ? next : null;
  const key = `v9-task:${season.world.slug}:${match?.id ?? 'none'}`;
  const [lineup, setLineup] = useSharedKept<string[] | null>(`${key}:roster`, null);
  const [available, setAvailability] = useSharedKept<boolean>(`${key}:availability`, false);
  if (!match) return { list: [], lineup: null, setLineup, setAvailability, open: 0 };
  const list: Task[] = [
    { id: 'roster', match, due: match.at === null ? null : match.at - HOUR, done: lineup !== null },
    { id: 'availability', match, due: match.at === null ? null : Math.max(season.now + 6 * HOUR, match.at - 2 * DAY), done: available },
  ];
  return { list, lineup, setLineup, setAvailability, open: list.filter((x) => !x.done).length };
}
