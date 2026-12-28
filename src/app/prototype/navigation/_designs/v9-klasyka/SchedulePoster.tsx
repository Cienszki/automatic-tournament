'use client';

// Terminarz, "Plakat" (WP-76, the owner's choice in WP-79; WP-82 round 7): a step of the schedule as
// a fixtures poster that fills the window, on a computer and on a phone alike. The steps are the
// folder tabs the frame draws above the page (Selectors.tsx, PageTabs), so the poster never repeats
// their name: its title is its dates. A Swiss round and a playoff round are centred pairs, a league's
// matchday its divisions side by side (ScheduleDivisions.tsx), a calendar its weeks (ScheduleWeek.tsx).
// Every match carries its own day quietly, a live match is the loudest thing on the page.

import { useTranslations } from 'next-intl';
import React, { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { dash } from '../../_shared/pieces/GroupTable';
import { useSideName } from '../../_shared/pieces/matches';
import type { Season, SeasonMatch, Unit } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { rangeLong } from '../../_shared/season/units';
import { t as shared } from '../../_shared/text';
import { Facts, GREY, inkOf, isReplayed, lost, Name, useRoom, won } from './scheduleParts';
import { ScheduleDivisions } from './ScheduleDivisions';
import './schedule.css';

// -- What a step and a match say -------------------------------------------------------------------

/** "pn 20.10 – śr 22.10", or one day. */
export function datesOf(season: Season, u: Unit): string | null {
  const times = u.matches.map((m) => m.at).filter((x): x is number => x !== null);
  if (!times.length) return null;
  const a = words(Math.min(...times), season.zone);
  const b = words(Math.max(...times), season.zone);
  return a.date === b.date ? `${a.weekdayLong} ${a.dateLong}` : `${a.weekday} ${a.dateLong} – ${b.weekday} ${b.dateLong}`;
}

/** The poster's title, which the tab above does not already say: its dates ("20–26 października"). */
export function posterTitle(season: Season, u: Unit): string | null {
  const times = u.matches.map((m) => m.at).filter((x): x is number => x !== null);
  return times.length ? rangeLong(Math.min(...times), Math.max(...times), season.zone) : null;
}

/** Swiss: a team's record before the round ("2–1"); null in the first round and elsewhere. */
function recordBefore(season: Season, m: SeasonMatch, side: 'a' | 'b'): string | null {
  const id = m[side];
  if (m.stageKind !== 'swiss' || !id) return null;
  const before = season.matches.filter((x) => (x.a === id || x.b === id) && x.stageKind === 'swiss' && x.round < m.round && (x.status === 'done' || x.status === 'bye'));
  const w = before.filter((x) => x.status === 'bye' || x.winnerId === id).length;
  return before.length ? dash(w, before.length - w) : null;
}

/** The score, or the time, or the day by which it must be played; a live score the largest thing on the page. */
function Middle({ m, size }: { m: SeasonMatch; size: number }) {
  const season = useSeason();
  if (m.scoreA !== null && m.scoreB !== null) {
    const live = m.status === 'live';
    const c = (s: 'a' | 'b') => (live ? 'var(--ink-title)' : won(m, s) ? 'var(--mark)' : lost(m, s) ? GREY : 'var(--ink)');
    return (
      <span className="font-logik-extended-bold tabular-nums whitespace-nowrap leading-none" style={{ fontSize: live ? size * 1.2 : size }}>
        <span style={{ color: c('a') }}>{m.scoreA}</span><span className="mx-[.18em]" style={{ color: GREY }}>:</span><span style={{ color: c('b') }}>{m.scoreB}</span>
      </span>
    );
  }
  if (m.at === null) return <span className="font-logik-extended-bold tabular-nums leading-none whitespace-nowrap" style={{ fontSize: size * 0.6, color: 'var(--ink-muted)' }}>{m.deadline ? shared('schedule.until', { date: words(m.deadline, season.zone).date }) : shared('schedule.toBeSet')}</span>;
  return <span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: size * 0.8, color: 'color-mix(in srgb, var(--ink) 88%, transparent)' }}>{words(m.at, season.zone).time}</span>;
}

// -- The poster ------------------------------------------------------------------------------------

/**
 * One match across the poster: names, crests, the score or time between them, and under it the day,
 * the stage and the format. The row is one link to the match's sheet; "Oglądaj" and "Castuj" stand on it.
 * `narrow` (a phone): the line of facts above the pair, smaller crests, names on up to two lines.
 */
function PosterLine({ m, size, narrow }: { m: SeasonMatch; size: number; narrow: boolean }) {
  const season = useSeason();
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const live = m.status === 'live';
  const dim = (s: 'a' | 'b') => ({ opacity: lost(m, s) ? 0.6 : 1 });
  const name = (s: 'a' | 'b', text: string) => {
    const record = recordBefore(season, m, s);
    return (
      <span className={cn('min-w-0 w-full flex flex-col', narrow ? 'items-center text-center' : s === 'a' && 'items-end text-right')}>
        <Name text={text} className="font-logik-extended-bold uppercase" style={{ color: inkOf(m, s) }} />
        {record && <span className={cn('tabular-nums leading-tight', narrow ? 'text-[12px] mt-0.5' : 'text-[14px] mt-1')} style={{ color: 'var(--ink-muted)' }}>{record}</span>}
      </span>
    );
  };
  const link = <PlaceLink to={m.place} aria-label={`${a.text} – ${b.text}`} className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" />;
  const layer = 'relative pointer-events-none [&_a]:pointer-events-auto';
  if (narrow) {
    // A phone: the facts above, each team its crest over its name, the score or time between them.
    return (
      <div data-replayed={isReplayed(season, m) ? '' : undefined} className={cn('v9-pl relative px-1 py-3 transition-colors hover:bg-[var(--wash)]', live && 'v9-pl-live')} style={{ '--s': '26px' } as React.CSSProperties}>
        {link}
        <Facts m={m} day className="relative justify-center mb-2" />
        <div className={cn(layer, 'grid items-start gap-x-2')} style={{ gridTemplateColumns: 'minmax(0,1fr) 84px minmax(0,1fr)' }}>
          {(['a', 'b'] as const).map((s) => (
            <span key={s} className={cn('min-w-0 flex flex-col items-center gap-1.5', s === 'b' && 'col-start-3 row-start-1')}>
              <span style={dim(s)}><TeamCrest team={(s === 'a' ? a : b).team} size={34} /></span>
              {name(s, (s === 'a' ? a : b).text)}
            </span>
          ))}
          <span className="col-start-2 row-start-1 self-center flex justify-center pb-4"><Middle m={m} size={live ? 24 : 22} /></span>
        </div>
      </div>
    );
  }
  const mid = Math.max(260, Math.round(size * 3));
  return (
    <div data-replayed={isReplayed(season, m) ? '' : undefined} className={cn('v9-pl relative rounded-md px-4 py-2 transition-colors hover:bg-[var(--wash)]', live && 'v9-pl-live')} style={{ minHeight: size * (live ? 1.9 : 1.45), '--s': `${size * 0.8}px` } as React.CSSProperties}>
      {link}
      <div className={cn(layer, 'grid items-center gap-x-3')} style={{ gridTemplateColumns: `minmax(0,1fr) ${size}px ${mid}px ${size}px minmax(0,1fr)`, minHeight: size * (live ? 1.8 : 1.3) }}>
        <span className="min-w-0">{name('a', a.text)}</span>
        <span style={dim('a')}><TeamCrest team={a.team} size={size} /></span>
        <span className="flex flex-col items-center justify-center gap-1.5 min-w-0">
          <Middle m={m} size={size * 0.62} />
          <Facts m={m} day className="justify-center" />
        </span>
        <span style={dim('b')}><TeamCrest team={b.team} size={size} /></span>
        <span className="min-w-0">{name('b', b.text)}</span>
      </div>
    </div>
  );
}

/**
 * The poster: its title, then the matches. Whether it is a phone's is a container query on its own width
 * (schedule.css), so the first paint, before the page's code runs, is already the right one.
 */
function Poster({ unit }: { unit: Unit }) {
  const season = useSeason();
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  // Each row is 1.45 sizes tall (a live one 1.9) plus its gap; the title and the margins take 150 px.
  const rows = unit.matches.reduce((sum, m) => sum + (m.status === 'live' ? 1.95 : 1.5), 0) || 1;
  const size = Math.round(Math.max(34, Math.min(80, (room.h - 150) / rows)));
  const title = posterTitle(season, unit);
  return (
    <div ref={ref} className="v9-poster flex-1 min-h-0 min-w-0 flex flex-col">
      <div className="v9-zoom w-full flex flex-col items-center">
      <h1 data-screen-title tabIndex={-1} className="v9-poster-title font-logik-extended-bold uppercase leading-none text-center outline-none" style={{ color: 'var(--ink-title)' }}>
        <span className="sr-only">{unit.label}{title ? ', ' : ''}</span>{title}
      </h1>
      <div className="v9-poster-wide w-full max-w-[1320px] grid gap-1">
        {unit.matches.map((m) => <PosterLine key={m.id} m={m} size={size} narrow={false} />)}
      </div>
      <div className="v9-poster-narrow w-full grid [&>*+*]:border-t [&>*+*]:border-[var(--line)]">
        {unit.matches.map((m) => <PosterLine key={m.id} m={m} size={size} narrow />)}
      </div>
      </div>
    </div>
  );
}

/** Terminarz as the poster of one step; the frame draws the steps as folder tabs above it. */
export function SchedulePoster({ at }: { at: number }) {
  const season = useSeason();
  const unit = season.units[at];
  return (
    <div className="v9-sched flex-1 pb-5 flex flex-col">
      {!unit ? null : unit.pending ? (
        <div className="flex-1 grid place-items-center text-center px-4">
          <div>
            <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-2xl outline-none" style={{ color: 'var(--ink-heading)' }}><span className="sr-only">{unit.label}, </span>{shared('schedule.pendingTitle')}</h1>
            <p className="mt-2" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.pending', { n: unit.pending + 1, prev: unit.pending })}</p>
          </div>
        </div>
      ) : <div key={unit.key} className="flex-1 min-h-0 flex flex-col">{season.format === 'league' && unit.matches.some((m) => m.groupId) ? <ScheduleDivisions unit={unit} /> : <Poster unit={unit} />}</div>}
      {unit && unit.byes.length > 0 && <p className="mt-4 px-4 text-[14px] shrink-0 text-center" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
    </div>
  );
}
