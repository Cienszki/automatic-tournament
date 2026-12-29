'use client';

// How an MMR-limited tournament's Terminarz cuts its dated matches into pages, "Strony" (the owner's
// choice, 2026-12-30). The captains set the times, so the days are irregular. A page is a week, Monday
// to Sunday; a week with more matches than one screen reads well is shared out into two or three pages of
// whole days, as even as they can be. So a new time changes only its own week's pages. A page's address
// is its first day, and any day opens the page it stands in.

import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey } from '../../_shared/season/time';
import { mondayOf, rangeLong, rangeShort } from '../../_shared/season/units';

export interface Day { key: string; at: number; today: boolean; matches: SeasonMatch[] }
export interface Step { key: string; label: string; title: string; days: Day[]; matches: SeasonMatch[]; place: Place }

/** Whether the captains set the times, so Terminarz goes by pages. */
export const byPages = (season: Season): boolean => season.format === 'mmr-limited';

function daysOf(season: Season): Day[] {
  const today = dayKey(season.now, season.zone);
  return season.days.map((d) => ({ key: d.key, at: d.at, today: d.key === today, matches: [...d.matches].sort((a, b) => a.at! - b.at! || (a.id < b.id ? -1 : 1)) }));
}

/** The most matches a page shows at a comfortable size. */
const PAGE = 11;
const count = (days: readonly Day[]) => days.reduce((n, d) => n + d.matches.length, 0);

/** A week's days in as few pages as `PAGE` allows, cut where they come out most even. */
function pagesOf(week: Day[]): Day[][] {
  const parts = Math.min(week.length, Math.ceil(count(week) / PAGE));
  if (parts < 2) return [week];
  let best: { most: number; cut: Day[][] } | null = null;
  for (let i = 1; i <= week.length - parts + 1; i++) {
    const head = week.slice(0, i);
    const rest = parts === 2 ? [week.slice(i)] : pagesInto(week.slice(i), parts - 1);
    const most = Math.max(count(head), ...rest.map(count));
    if (!best || most < best.most) best = { most, cut: [head, ...rest] };
  }
  return best!.cut;
}
function pagesInto(days: Day[], parts: number): Day[][] {
  if (parts < 2) return [days];
  const all = Array.from({ length: days.length - parts + 1 }, (_, i) => [days.slice(0, i + 1), ...pagesInto(days.slice(i + 1), parts - 1)]);
  return all.reduce((a, b) => (Math.max(...b.map(count)) < Math.max(...a.map(count)) ? b : a));
}

const kept = new WeakMap<Season, Step[]>();
export function schedSteps(season: Season): Step[] {
  const hit = kept.get(season);
  if (hit) return hit;
  const weeks = new Map<string, Day[]>();
  for (const d of daysOf(season)) { const k = mondayOf(d.key); weeks.set(k, [...(weeks.get(k) ?? []), d]); }
  const steps = [...weeks.values()].flatMap(pagesOf).map((g): Step => ({
    key: g[0].key, days: g, matches: g.flatMap((d) => d.matches), place: { kind: 'schedule', unit: g[0].key },
    label: rangeShort(g[0].at, g[g.length - 1].at, season.zone), title: rangeLong(g[0].at, g[g.length - 1].at, season.zone),
  }));
  kept.set(season, steps);
  return steps;
}

/** The page an address opens: the one with its day, else the next one after it; without a day, the one now. -1: no such address. */
export function stepAt(season: Season, steps: readonly Step[], unit?: string): number {
  if (!steps.length) return -1;
  const day = unit ? /^\d{4}-\d{2}-\d{2}/.exec(unit)?.[0] : dayKey((season.live[0] ?? season.upcoming.find((m) => m.at !== null))?.at ?? season.now, season.zone);
  if (!day) return -1;
  const i = steps.findIndex((s) => s.days[s.days.length - 1].key >= day);
  return i < 0 ? steps.length - 1 : i;
}
