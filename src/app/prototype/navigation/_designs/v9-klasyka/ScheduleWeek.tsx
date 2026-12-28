'use client';

// Terminarz of an MMR-limited tournament (WP-90, NAVIGATION.md section 9). Its captains agree on the
// times, so the days are irregular: a tab is a week, and the week is a poster of its days with
// matches, one band under another. A day is its date in large type and its fixtures beside it, as
// many across as fit; a busy day grows, a day with one match stays slim, an empty day is not drawn.
// The day that matters (today, else the next match day) stands on the theme's colour in larger type,
// its live matches first and largest. The type is sized so that a week fills the window.

import { useTranslations } from 'next-intl';
import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import type { Season, SeasonMatch, Unit } from '../../_shared/season/season';
import { dayKey, words } from '../../_shared/season/time';
import { Fixture, useRoom } from './scheduleParts';

type Tone = 'loud' | 'past' | 'next';
interface Row { across: number; loud: boolean; matches: SeasonMatch[] }
interface Day { key: string; at: number; tone: Tone; today: boolean; rows: Row[] }

/** The day the visitor came for: today while something is on or still to play, else the next match day. */
function loudDay(season: Season): string | null {
  const next = season.live[0] ?? season.upcoming.find((m) => m.at !== null);
  return next?.at ? dayKey(next.at, season.zone) : null;
}

const cut = (list: SeasonMatch[], across: number, loud: boolean): Row[] =>
  Array.from({ length: Math.ceil(list.length / across) }, (_, i) => ({ across, loud, matches: list.slice(i * across, (i + 1) * across) }));

/** The day's rows: live matches first, two across; the others as many across as the week has. */
function rowsOf(matches: SeasonMatch[], tone: Tone, across: number): Row[] {
  if (tone !== 'loud') return cut(matches, across, false);
  const live = matches.filter((m) => m.status === 'live');
  const rest = matches.filter((m) => m.status !== 'live');
  if (matches.length <= 2) return cut([...live, ...rest], 2, true);
  return [...cut(live, Math.min(2, across), true), ...cut(rest, live.length || rest.length > 2 ? across : Math.min(2, across), false)];
}

function daysOf(season: Season, unit: Unit): Day[] {
  const loud = loudDay(season);
  const today = dayKey(season.now, season.zone);
  const byDay = new Map<string, SeasonMatch[]>();
  for (const m of unit.matches) { const k = dayKey(m.at!, season.zone); byDay.set(k, [...(byDay.get(k) ?? []), m]); }
  const across = Math.min(3, Math.max(2, ...[...byDay.values()].map((x) => x.length)));
  return [...byDay].map(([key, matches]) => {
    const tone: Tone = key === loud ? 'loud' : key < today ? 'past' : 'next';
    return { key, at: matches[0].at!, tone, today: key === today, rows: rowsOf(matches, tone, across) };
  });
}

// A line of a fixture is `size` tall; the loud day's lines are larger, its live ones the largest.
const LOUD = 1.2;
const LIVE = 1.6;
/** The size at which the days fill `h`: each row is two lines and the facts under them. */
function sizeFor(days: Day[], h: number): number {
  let lines = 0;
  let fixed = 0;
  for (const d of days) {
    fixed += d.tone === 'loud' ? 46 : 12;
    for (const r of d.rows) { lines += 2 * (r.loud ? LIVE : d.tone === 'loud' ? LOUD : 1); fixed += 34; }
  }
  return Math.round(Math.max(24, Math.min(lines <= 8 ? 52 : 38, (h - fixed - 44) / (lines || 1))));
}

export function ScheduleWeek({ unit }: { unit: Unit }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const days = daysOf(season, unit);
  const size = sizeFor(days, room.h);
  // A phone opens at the day that matters, not at the week's Monday (which may be some screens above).
  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    const frame = requestAnimationFrame(() => {
      const top = ref.current?.querySelector('[data-tone="loud"]')?.getBoundingClientRect().top;
      if (top !== undefined && window.scrollY < 10 && top > window.innerHeight * 0.6) window.scrollTo({ top: top - 64 });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div ref={ref} className="v9-week flex-1 min-w-0">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{unit.label}</h1>
      <div className="v9-zoom v9-wk" style={{ '--s': `${size}px` } as React.CSSProperties}>
        {days.map((d) => {
          const w = words(d.at, season.zone);
          return (
            <section key={d.key} id={d.key} className="v9-wk-day" data-tone={d.tone} aria-label={`${w.weekdayLong}, ${w.dateLong}`}>
              <h2 className="v9-wk-date">
                <span className="v9-wk-num font-logik-extended-bold tabular-nums">{w.day}</span>
                <span className="v9-wk-name">{d.today ? t('plakat.today', { day: w.weekdayLong }) : w.weekdayLong}</span>
              </h2>
              <div className="v9-wk-rows">
                {d.rows.map((r, i) => (
                  <div key={i} className={cn('v9-wk-row', r.loud && 'v9-wk-live')} style={{ '--c': r.across } as React.CSSProperties}>
                    {r.matches.map((m) => <Fixture key={m.id} m={m} size={Math.round(Math.min(64, size * (r.loud ? LIVE : d.tone === 'loud' ? LOUD : 1)))} tone={r.loud ? 'live' : d.tone === 'loud' ? 'loud' : undefined} />)}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
