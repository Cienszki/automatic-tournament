'use client';

// Terminarz of an MMR-limited tournament, five versions to choose from (WP-90, round 8). Its captains
// set the times, so the days are irregular; the versions differ in how time is cut (scheduleCut.ts) and
// share the poster's look: centred pairs, the score or the hour between the crests, quiet facts. Each
// step fits the window at 1920 x 1080, its type growing when it holds few matches.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { useVariant } from '../../_shared/picker';
import { TeamCrest } from '../../_shared/pieces/basics';
import { useSideName } from '../../_shared/pieces/matches';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { DAY, dayKey, words } from '../../_shared/season/time';
import { Middle, PosterLine, ROW } from './SchedulePoster';
import { daysOf, SCHED_VERSIONS, schedSteps, stepAt, type Day, type Step } from './scheduleCut';
import { Facts, inkOf, isNext, isReplayed, lost, MyNextLine, Name, useRoom } from './scheduleParts';
import './schedule-versions.css';

const WEEKDAYS = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];
const weekdayOf = (key: string) => WEEKDAYS[new Date(`${key}T12:00:00Z`).getUTCDay()];
const clamp = (min: number, x: number, max: number) => Math.round(Math.max(min, Math.min(max, x)));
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
function Lines({ matches, size, mid, day, className }: { matches: readonly SeasonMatch[]; size: number; mid?: number; day?: boolean; className?: string }) {
  const season = useSeason();
  const line = (m: SeasonMatch, narrow: boolean) => <PosterLine key={m.id} m={m} size={size} narrow={narrow} mid={mid} day={!!day} time={m.scoreA !== null} next={lit(season, m)} wrapAt={0.8} />;
  return (
    <>
      <div className={cn('v9-poster-wide w-full gap-1', className)}>{matches.map((m) => line(m, false))}</div>
      <div className="v9-poster-narrow w-full [&>*+*]:border-t [&>*+*]:border-[var(--line)]">{matches.map((m) => line(m, true))}</div>
    </>
  );
}

// -- 1 Strony --------------------------------------------------------------------------------------

function Pages({ step }: { step: Step }) {
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const size = clamp(34, (room.h - 40 - step.days.length * 48) / (step.matches.length * (ROW + 0.06)), 84);
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom w-full">
        {step.days.map((d) => <section key={d.key}><DayRule day={d} /><Lines matches={d.matches} size={size} /></section>)}
      </div>
    </div>
  );
}

// -- 2 Dzień ---------------------------------------------------------------------------------------

/** The match days in a row, in the place of the folder tabs: weekday, date, a mark for every match. */
export function DayStrip({ unit }: { unit?: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const strip = useRef<HTMLDivElement>(null);
  const steps = schedSteps(season, 2);
  const at = stepAt(season, steps, unit);
  useLayoutEffect(() => {
    const box = strip.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && el && box.scrollWidth > box.clientWidth) box.scrollLeft = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
  }, [at]);
  return (
    <div ref={strip} className="v9-days nav-noscroll">
      {steps.map(({ days: [d], place, title }, i) => (
        <PlaceLink key={d.key} to={place} replace title={title} aria-current={i === at ? 'page' : undefined} className="v9-dayt" data-today={d.today ? '' : undefined}>
          <span className="v9-dayt-week">{d.today ? t('plakat.now') : weekdayOf(d.key)}</span>
          <span className="font-logik-extended-bold tabular-nums">{words(d.at, season.zone).day}</span>
          <Marks day={d} />
        </PlaceLink>
      ))}
    </div>
  );
}

/** One mark for every match of a day: played, live, to come. */
const Marks = ({ day }: { day: Day }) => <span aria-hidden className="v9-marks">{day.matches.map((m) => <i key={m.id} data-status={m.status} />)}</span>;

/** A day's only match: the crests as large as the window lets them be, the names under them. */
function Solo({ m, h, most = 320, day }: { m: SeasonMatch; h: number; most?: number; day?: boolean }) {
  const season = useSeason();
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const size = clamp(150, h * 0.36, most);
  return (
    <div className={cn('v9-solo relative w-full', m.status === 'live' ? 'v9-pl-live' : lit(season, m) && 'v9-pl-next')}>
      <PlaceLink to={m.place} aria-label={`${a.text} – ${b.text}`} className="absolute inset-0 outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" />
      <div className="relative pointer-events-none grid items-center" style={{ gridTemplateColumns: 'minmax(0,1fr) 380px minmax(0,1fr)' }}>
        {(['a', 'b'] as const).map((s) => (
          <span key={s} className={cn('row-start-1 min-w-0 flex flex-col items-center gap-6 text-center', s === 'b' && 'col-start-3')}>
            <span style={{ opacity: lost(m, s) ? 0.6 : 1 }}><TeamCrest team={(s === 'a' ? a : b).team} size={size} /></span>
            <Name text={(s === 'a' ? a : b).text} max={46} className="font-logik-extended-bold uppercase" style={{ color: inkOf(m, s) }} />
          </span>
        ))}
        <span className="col-start-2 row-start-1 flex flex-col items-center gap-5"><Middle m={m} size={96} /><Facts m={m} day={day} time={m.scoreA !== null} className="v9-facts-one !text-[14px]" /></span>
      </div>
    </div>
  );
}

function OneDay({ steps, at }: { steps: Step[]; at: number }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const { matches } = steps[at];
  const size = clamp(34, (room.h - 60) / (matches.length * (ROW + 0.06)), 110);
  const arrow = (to: Step | undefined, label: string, Icon: typeof ChevronLeft, side: string) => to && (
    <PlaceLink to={to.place} replace aria-label={label} title={to.title} className={cn('v9-sv-turn', side)}><Icon aria-hidden className="w-7 h-7" /></PlaceLink>
  );
  return (
    <div ref={ref} className="v9-poster relative flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom w-full px-0 lg:px-14">
        {matches.length === 1
          ? <><div className="v9-poster-wide"><Solo m={matches[0]} h={room.h} day /></div><div className="v9-poster-narrow"><PosterLine m={matches[0]} size={size} narrow day time={matches[0].scoreA !== null} next={lit(season, matches[0])} /></div></>
          : <Lines matches={matches} size={size} day />}
      </div>
      {arrow(steps[at - 1], t('keys.prev'), ChevronLeft, 'left-0')}
      {arrow(steps[at + 1], t('keys.next'), ChevronRight, 'right-0')}
    </div>
  );
}

// -- 3 Tydzień -------------------------------------------------------------------------------------

/** A match on one line: the pair in the middle, its facts in the right margin. */
function WeekRow({ m, h }: { m: SeasonMatch; h: number }) {
  const season = useSeason();
  const sides = { a: useSideName(m, 'a'), b: useSideName(m, 'b') };
  const crest = Math.round(Math.min(h * 0.8, 84));
  const team = (s: 'a' | 'b') => (
    <span className={cn('v9-wr-team', s === 'a' && 'flex-row-reverse text-right')}>
      <span style={{ opacity: lost(m, s) ? 0.6 : 1 }}><TeamCrest team={sides[s].team} size={crest} className="v9-wr-crest" /></span>
      <Name text={sides[s].text} wrapAt={0.8} className="font-logik-extended-bold uppercase [text-wrap:balance] flex-1 min-w-0" style={{ color: inkOf(m, s) }} />
    </span>
  );
  return (
    <div className={cn('v9-wr', m.status === 'live' ? 'v9-pl-live' : lit(season, m) && 'v9-pl-next')} data-replayed={isReplayed(season, m) ? '' : undefined} style={{ height: h, '--s': `${Math.min(h * 0.82, 62)}px` } as React.CSSProperties}>
      <PlaceLink to={m.place} aria-label={`${sides.a.text} – ${sides.b.text}`} className="absolute inset-0 outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" />
      {team('a')}
      <span className="grid place-items-center"><Middle m={m} size={Math.min(h * 0.56, 46)} /></span>
      {team('b')}
      <Facts m={m} time={m.scoreA !== null} className="v9-wr-facts" />
    </div>
  );
}

function Week({ step }: { step: Step }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const h = clamp(30, (room.h - 40 - step.days.length * 14) / step.matches.length, 104);
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom w-full">
        {step.days.map((d) => {
          const w = words(d.at, season.zone);
          return (
            <section key={d.key} className="v9-wd" data-today={d.today ? '' : undefined}>
              <h2 style={{ height: h }}><b className="font-logik-extended-bold tabular-nums">{w.day}</b><span>{d.today ? t('plakat.today', { day: w.weekdayLong }) : w.weekdayLong}</span></h2>
              <div className="v9-poster-wide min-w-0">{d.matches.map((m) => <WeekRow key={m.id} m={m} h={h} />)}</div>
              <div className="v9-poster-narrow min-w-0 [&>*+*]:border-t [&>*+*]:border-[var(--line)]">{d.matches.map((m) => <PosterLine key={m.id} m={m} size={40} narrow day={false} time={m.scoreA !== null} next={lit(season, m)} />)}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// -- 4 Teraz ---------------------------------------------------------------------------------------

function Half({ title, list, per, columns, size }: { title: string; list: SeasonMatch[]; per: number; columns: 1 | 2; size: number }) {
  const t = useTranslations('v9');
  const [page, setPage] = useState(0);
  const n = per * columns;
  const shown = list.slice(page * n, (page + 1) * n);
  const last = Math.max(0, Math.ceil(list.length / n) - 1);
  return (
    <section className="v9-half" data-columns={columns}>
      <header>
        <h2 className="font-logik-extended-bold">{title}</h2>
        {last > 0 && (
          <span className="flex">
            <button type="button" disabled={!page} onClick={() => setPage(page - 1)} aria-label={t('keys.prev')}><ChevronLeft aria-hidden className="w-6 h-6" /></button>
            <button type="button" disabled={page === last} onClick={() => setPage(page + 1)} aria-label={t('keys.next')}><ChevronRight aria-hidden className="w-6 h-6" /></button>
          </span>
        )}
      </header>
      <div className="v9-half-cols" style={{ minHeight: last ? per * (Math.round(size * ROW) + 4) : undefined }}>
        {Array.from({ length: columns }, (_, i) => <div key={i} className="min-w-0"><Lines matches={shown.slice(i * per, (i + 1) * per)} size={size} mid={214} day /></div>)}
      </div>
    </section>
  );
}

function Now() {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const all = daysOf(season).flatMap((d) => d.matches);
  const live = all.filter((m) => m.status === 'live');
  const results = all.filter((m) => m.status === 'done').reverse();
  const ahead = all.filter((m) => m.status === 'upcoming');
  const big = clamp(56, 100 - live.length * 10, 84);
  const top = live.length * (big * ROW + 4) + (live.length ? 24 : 0);
  const per = clamp(4, (room.h - 100 - top) / 76, 10);
  const size = clamp(40, (room.h - 100 - top) / per / (ROW + 0.08), 62);
  const both = results.length > 0 && ahead.length > 0;
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom w-full">
        {live.length > 0 && <div className="mb-6"><Lines matches={live} size={big} /></div>}
        <div className="v9-halves" data-both={both ? '' : undefined}>
          {results.length > 0 && <Half title={t('plakat.results')} list={results} per={per} columns={both ? 1 : 2} size={size} />}
          {ahead.length > 0 && <Half title={t('plakat.ahead')} list={ahead} per={per} columns={both ? 1 : 2} size={size} />}
        </div>
      </div>
    </div>
  );
}

// -- 5 Kalendarz -----------------------------------------------------------------------------------

const noon = (key: string) => Date.parse(`${key}T12:00:00Z`);
const keyOf = (at: number) => new Date(at).toISOString().slice(0, 10);

function Calendar({ steps, at }: { steps: Step[]; at: number }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const step = steps[at];
  const byDay = new Map(steps.map((s, i) => [s.key, { step: s, i }]));
  const first = noon(steps[0].key);
  const monday = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY;
  const weeks = Math.ceil((noon(steps[steps.length - 1].key) - monday + DAY) / (7 * DAY));
  const today = dayKey(season.now, season.zone);
  const row = clamp(48, (room.h - 90) / weeks, 86);
  const size = clamp(34, (room.h - 110) / (step.matches.length * (ROW + 0.06)), step.matches.length < 4 ? 96 : 70);
  return (
    <div ref={ref} className="v9-poster flex-1 min-w-0 flex flex-col">
      <div className="v9-zoom v9-cald w-full">
        <div className="v9-month" style={{ '--row': `${row}px` } as React.CSSProperties}>
          {['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'].map((d) => <span key={d} className="v9-month-head">{d}</span>)}
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const key = keyOf(monday + i * DAY);
            const w = words(noon(key), season.zone);
            const hit = byDay.get(key);
            const text = <span className="v9-month-day">{w.day}{(i === 0 || w.day === 1) && <small>{w.dateShort.split(' ')[1]}</small>}</span>;
            if (!hit) return <span key={key} className="v9-month-off" data-today={key === today ? '' : undefined}>{text}</span>;
            return (
              <PlaceLink key={key} to={hit.step.place} replace title={hit.step.title} aria-current={hit.i === at ? 'page' : undefined} data-today={key === today ? '' : undefined} className="v9-month-on font-logik-extended-bold">
                {text}<Marks day={hit.step.days[0]} />
              </PlaceLink>
            );
          })}
        </div>
        <div className="v9-cald-day min-w-0">
          <DayRule day={step.days[0]} />
          <div className="v9-cald-list">
            {step.matches.length === 1
              ? <><div className="v9-poster-wide"><Solo m={step.matches[0]} h={room.h} most={230} /></div><div className="v9-poster-narrow"><PosterLine m={step.matches[0]} size={size} narrow day={false} time={step.matches[0].scoreA !== null} next={lit(season, step.matches[0])} /></div></>
              : <Lines matches={step.matches} size={size} mid={310} />}
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------------------------------------------------

/** The chosen version, on the step the address names. */
export function ScheduleVersions({ unit }: { unit?: string }) {
  const season = useSeason();
  const version = useVariant('sched', 'Terminarz', SCHED_VERSIONS);
  const steps = schedSteps(season, version);
  const at = stepAt(season, steps, unit);
  const step = steps[at];
  const box = useRef<HTMLDivElement>(null);
  // A phone opens a page or a week at today, not at its first day (which may be some screens above).
  useEffect(() => {
    if (window.innerWidth >= 1024 || (version !== 1 && version !== 3)) return;
    const frame = requestAnimationFrame(() => {
      const top = box.current?.querySelector('[data-today]')?.getBoundingClientRect().top;
      if (top !== undefined && window.scrollY < 10 && top > window.innerHeight * 0.5) window.scrollTo({ top: top - 12 });
    });
    return () => cancelAnimationFrame(frame);
  }, [version, step.key]);
  return (
    <div ref={box} className="v9-sched v9-sv flex-1 flex flex-col">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{step.title}</h1>
      <MyNextLine shown={step.matches} />
      {version === 1 ? <Pages step={step} /> : version === 2 ? <OneDay steps={steps} at={at} /> : version === 3 ? <Week step={step} /> : version === 4 ? <Now /> : <Calendar steps={steps} at={at} />}
    </div>
  );
}
