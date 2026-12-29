'use client';

// How each version of an MMR-limited tournament's Terminarz cuts its dated matches into steps
// (ScheduleVersions.tsx draws them, `&x-sched=N` chooses). The captains set the times, so the days are
// irregular; a step's address is always a day, and any day opens the step it stands in.
//   1 Strony     whole days packed into pages of about eight matches
//   2 Dzień      a match day
//   3 Tydzień    Monday to Sunday
//   4 Teraz      no steps: results and fixtures meet at now
//   5 Kalendarz  a match day, chosen in the season's calendar

import { useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey } from '../../_shared/season/time';
import { rangeLong, rangeShort } from '../../_shared/season/units';

export const SCHED_VERSIONS = ['Strony', 'Dzień', 'Tydzień', 'Teraz', 'Kalendarz'] as const;

export interface Day { key: string; at: number; today: boolean; matches: SeasonMatch[] }
export interface Step { key: string; label: string; title: string; days: Day[]; matches: SeasonMatch[]; place: Place }

/** The version on screen; 0 for the other formats, whose schedule is settled. */
export function useSchedVersion(): number {
  const season = useSeason();
  const n = Number(useNav().query('x-sched'));
  if (season.format !== 'mmr-limited') return 0;
  return Number.isInteger(n) && n >= 1 && n <= SCHED_VERSIONS.length ? n : 1;
}

export function daysOf(season: Season): Day[] {
  const today = dayKey(season.now, season.zone);
  return season.days.map((d) => ({ key: d.key, at: d.at, today: d.key === today, matches: [...d.matches].sort((a, b) => a.at! - b.at! || (a.id < b.id ? -1 : 1)) }));
}

const PAGE = 8;
/** Whole days into pages as even as they can be, about `PAGE` matches each. */
function pages(days: Day[]): Day[][] {
  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }];
  for (let i = 1; i <= days.length; i++) {
    let n = 0;
    let at = { cost: Infinity, from: i - 1 };
    for (let j = i - 1; j >= 0; j--) {
      n += days[j].matches.length;
      if (n > 11 && j < i - 1) break;
      const cost = best[j].cost + (n - PAGE) ** 2;
      if (cost < at.cost) at = { cost, from: j };
    }
    best.push(at);
  }
  const out: Day[][] = [];
  for (let i = days.length; i > 0; i = best[i].from) out.unshift(days.slice(best[i].from, i));
  return out;
}

const kept = new WeakMap<Season, Map<number, Step[]>>();
export function schedSteps(season: Season, version: number): Step[] {
  const mine = kept.get(season) ?? new Map<number, Step[]>();
  kept.set(season, mine);
  const hit = mine.get(version);
  if (hit) return hit;
  const days = daysOf(season);
  const groups = version === 1 ? pages(days)
    : version === 3 ? season.units.map((u) => days.filter((d) => u.matches.some((m) => dayKey(m.at!, season.zone) === d.key)))
    : version === 4 ? [days] : days.map((d) => [d]);
  const steps = groups.filter((g) => g.length).map((g): Step => ({
    key: g[0].key, days: g, matches: g.flatMap((d) => d.matches), place: { kind: 'schedule', unit: g[0].key },
    label: rangeShort(g[0].at, g[g.length - 1].at, season.zone), title: rangeLong(g[0].at, g[g.length - 1].at, season.zone),
  }));
  mine.set(version, steps);
  return steps;
}

/** The step an address opens: the one with its day, else the next one after it; without a day, the one now. -1: no such address. */
export function stepAt(season: Season, steps: readonly Step[], unit?: string): number {
  if (!steps.length) return -1;
  const day = unit ? /^\d{4}-\d{2}-\d{2}/.exec(unit)?.[0] : dayKey((season.live[0] ?? season.upcoming.find((m) => m.at !== null))?.at ?? season.now, season.zone);
  if (!day) return -1;
  const i = steps.findIndex((s) => s.days[s.days.length - 1].key >= day);
  return i < 0 ? steps.length - 1 : i;
}
