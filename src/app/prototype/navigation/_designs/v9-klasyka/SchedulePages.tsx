'use client';

// Terminarz of an MMR-limited tournament, "Strony" (the owner's choice, 2026-12-30): its days packed
// into pages (scheduleCut.ts) in the look of the Swiss poster: centred pairs, the score or the hour
// between the crests, quiet facts, each day named once. A page fits the window at 1920 x 1080, its type
// growing when it holds few matches.

import { useTranslations } from 'next-intl';
import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { PosterLine, ROW } from './SchedulePoster';
import { schedSteps, stepAt, type Day, type Step } from './scheduleCut';
import { isNext, MyNextLine, useRoom } from './scheduleParts';
import './schedule-pages.css';

/** The next match stands on a band only while nothing is live. */
const lit = (season: Season, m: SeasonMatch) => !season.live.length && isNext(season, m);

/** A day's name between two hairlines: "poniedziałek 29 czerwca", "dziś, niedziela 5 lipca". */
function DayRule({ day }: { day: Day }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const w = words(day.at, season.zone);
  return <h2 className="v9-rule font-logik-extended-bold" data-today={day.today ? '' : undefined}><span>{day.today ? t('plakat.today', { day: w.weekdayLong }) : w.weekdayLong} {w.dateLong}</span></h2>;
}

/** Matches as the poster's lines, on a computer and (below 640 px of its own width) on a phone. */
function Lines({ matches, size }: { matches: readonly SeasonMatch[]; size: number }) {
  const season = useSeason();
  const line = (m: SeasonMatch, narrow: boolean) => <PosterLine key={m.id} m={m} size={size} narrow={narrow} day={false} time={m.scoreA !== null} next={lit(season, m)} wrapAt={0.8} />;
  return (
    <>
      <div className="v9-poster-wide w-full gap-1">{matches.map((m) => line(m, false))}</div>
      <div className="v9-poster-narrow w-full [&>*+*]:border-t [&>*+*]:border-[var(--line)]">{matches.map((m) => line(m, true))}</div>
    </>
  );
}

function Page({ step }: { step: Step }) {
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const free = room.h - 40 - step.days.length * 48;
  const size = Math.round(Math.max(34, Math.min(84, free / (step.matches.length * (ROW + 0.06)))));
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className={cn('v9-zoom w-full')}>
        {step.days.map((d) => <section key={d.key} className="v9-day"><DayRule day={d} /><Lines matches={d.matches} size={size} /></section>)}
      </div>
    </div>
  );
}

/** The page the address names. */
export function SchedulePages({ unit }: { unit?: string }) {
  const season = useSeason();
  const steps = schedSteps(season);
  const step = steps[stepAt(season, steps, unit)];
  const box = useRef<HTMLDivElement>(null);
  // A phone opens a page at today, not at its first day (which may be some screens above).
  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    const frame = requestAnimationFrame(() => {
      const top = box.current?.querySelector('[data-today]')?.getBoundingClientRect().top;
      if (top !== undefined && window.scrollY < 10 && top > window.innerHeight * 0.5) window.scrollTo({ top: top - 12 });
    });
    return () => cancelAnimationFrame(frame);
  }, [step.key]);
  return (
    <div ref={box} className="v9-sched v9-sv flex-1 flex flex-col">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{step.title}</h1>
      <MyNextLine shown={step.matches} />
      <Page step={step} />
    </div>
  );
}
