'use client';

// Terminarz, "Plakat" (WP-76, the owner's choice in WP-79; WP-82 round 7): a step of the schedule as
// a fixtures poster that fills the window, on a computer and on a phone alike. The steps are the
// folder tabs the frame draws above the page (Selectors.tsx, PageTabs), so the poster never repeats
// their name, nor sums up its dates: every match carries its own day. A Swiss round and a playoff round
// are centred pairs, a league's matchday its divisions side by side (ScheduleDivisions.tsx), an
// MMR-limited tournament goes by pages (SchedulePages.tsx). A live match is the loudest thing
// on the page through its band alone: its row is as tall as any other, its score and names at the same level.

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
import { t as shared } from '../../_shared/text';
import { Facts, GREY, inkOf, isReplayed, lost, Name, useRoom, won } from './scheduleParts';
import { ScheduleDivisions } from './ScheduleDivisions';
import './schedule.css';

// -- What a step and a match say -------------------------------------------------------------------

/** Swiss: a team's record before the round ("2–1"); null in the first round and elsewhere. */
function recordBefore(season: Season, m: SeasonMatch, side: 'a' | 'b'): string | null {
  const id = m[side];
  if (m.stageKind !== 'swiss' || !id) return null;
  const before = season.matches.filter((x) => (x.a === id || x.b === id) && x.stageKind === 'swiss' && x.round < m.round && (x.status === 'done' || x.status === 'bye'));
  const w = before.filter((x) => x.status === 'bye' || x.winnerId === id).length;
  return before.length ? dash(w, before.length - w) : null;
}

/** The score, or the time, or the day by which it must be played. */
export function Middle({ m, size }: { m: SeasonMatch; size: number }) {
  const season = useSeason();
  if (m.scoreA !== null && m.scoreB !== null) {
    const live = m.status === 'live';
    const c = (s: 'a' | 'b') => (live ? 'var(--ink-title)' : won(m, s) ? 'var(--mark)' : lost(m, s) ? GREY : 'var(--ink)');
    return (
      <span className="font-logik-extended-bold tabular-nums whitespace-nowrap leading-none" style={{ fontSize: size }}>
        <span style={{ color: c('a') }}>{m.scoreA}</span><span className="mx-[.18em]" style={{ color: GREY }}>:</span><span style={{ color: c('b') }}>{m.scoreB}</span>
      </span>
    );
  }
  if (m.at === null) return <span className="font-logik-extended-bold tabular-nums leading-none whitespace-nowrap" style={{ fontSize: size * 0.6, color: 'var(--ink-muted)' }}>{m.deadline ? shared('schedule.until', { date: words(m.deadline, season.zone).date }) : shared('schedule.toBeSet')}</span>;
  return <span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: size * 0.8, color: 'color-mix(in srgb, var(--ink) 88%, transparent)' }}>{words(m.at, season.zone).time}</span>;
}

// -- The poster ------------------------------------------------------------------------------------

/** A row's height on the poster, in crest sizes: the same for every match, live or not. */
export const ROW = 1.45;

/**
 * One match across the poster: names, crests, the score or time between them, and under it one line of
 * facts: the day (`day`), the hour (`time`, when the score stands in its place), the stage and the
 * format. `mid`: the room between the crests. `next`: the match to come, on a band of the theme's
 * colour. The row is one link to the match's sheet; "Oglądaj" and "Castuj" stand on it.
 * `narrow` (a phone): the line of facts above the pair, smaller crests, names on up to two lines.
 */
export function PosterLine({ m, size, narrow, day = true, time, mid, next, wrapAt }: { m: SeasonMatch; size: number; narrow: boolean; day?: boolean; time?: boolean; mid?: number; next?: boolean; wrapAt?: number }) {
  const season = useSeason();
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const live = m.status === 'live';
  const dim = (s: 'a' | 'b') => ({ opacity: lost(m, s) ? 0.6 : 1 });
  const name = (s: 'a' | 'b', text: string) => {
    const record = recordBefore(season, m, s);
    return (
      <span className={cn('min-w-0 w-full flex flex-col', narrow ? 'items-center text-center' : s === 'a' && 'items-end text-right')}>
        <Name text={text} wrapAt={wrapAt} className="font-logik-extended-bold uppercase [text-wrap:balance]" style={{ color: inkOf(m, s) }} />
        {record && <span className={cn('tabular-nums leading-tight', narrow ? 'text-[12px] mt-0.5' : 'text-[14px] mt-1')} style={{ color: 'var(--ink-muted)' }}>{record}</span>}
      </span>
    );
  };
  const link = <PlaceLink to={m.place} aria-label={`${a.text} – ${b.text}`} className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" />;
  const layer = 'relative pointer-events-none [&_a]:pointer-events-auto';
  if (narrow) {
    // A phone: the facts above, each team its crest over its name, the score or time between them.
    return (
      <div data-replayed={isReplayed(season, m) ? '' : undefined} className={cn('v9-pl relative px-1 py-3 transition-colors hover:bg-[var(--wash)]', live ? 'v9-pl-live' : next && 'v9-pl-next')} style={{ '--s': '26px' } as React.CSSProperties}>
        {link}
        <Facts m={m} day={day} time={time} className="relative justify-center mb-2" />
        <div className={cn(layer, 'grid items-start gap-x-2')} style={{ gridTemplateColumns: 'minmax(0,1fr) 84px minmax(0,1fr)' }}>
          {(['a', 'b'] as const).map((s) => (
            <span key={s} className={cn('min-w-0 flex flex-col items-center gap-1.5', s === 'b' && 'col-start-3 row-start-1')}>
              <span style={dim(s)}><TeamCrest team={(s === 'a' ? a : b).team} size={34} /></span>
              {name(s, (s === 'a' ? a : b).text)}
            </span>
          ))}
          <span className="col-start-2 row-start-1 self-center flex justify-center pb-4"><Middle m={m} size={22} /></span>
        </div>
      </div>
    );
  }
  const between = mid ?? Math.max(340, Math.round(size * 3));
  return (
    <div data-replayed={isReplayed(season, m) ? '' : undefined} className={cn('v9-pl relative rounded-md px-4 transition-colors hover:bg-[var(--wash)]', live ? 'v9-pl-live' : next && 'v9-pl-next')} style={{ height: Math.round(size * ROW), '--s': `${Math.min(size * 0.8, mid ? (mid < 300 ? 40 : 46) : 68)}px` } as React.CSSProperties}>
      {link}
      <div className={cn(layer, 'h-full grid items-center gap-x-3')} style={{ gridTemplateColumns: `minmax(0,1fr) ${size}px ${between}px ${size}px minmax(0,1fr)` }}>
        <span className="min-w-0">{name('a', a.text)}</span>
        <span style={dim('a')}><TeamCrest team={a.team} size={size} /></span>
        <span className="flex flex-col items-center justify-center gap-1.5 min-w-0">
          <span className="grid place-items-center" style={{ height: size * 0.62 }}><Middle m={m} size={size * 0.62} /></span>
          <Facts m={m} day={day} time={time} className="v9-facts-one" />
        </span>
        <span style={dim('b')}><TeamCrest team={b.team} size={size} /></span>
        <span className="min-w-0">{name('b', b.text)}</span>
      </div>
    </div>
  );
}

/**
 * The poster: the round's matches. Whether it is a phone's is a container query on its own width
 * (schedule.css), so the first paint, before the page's code runs, is already the right one.
 */
function Poster({ unit }: { unit: Unit }) {
  const ref = useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  // A row and its gap are 1.5 sizes tall; the margins take 60 px.
  const size = Math.round(Math.max(34, Math.min(84, (room.h - 60) / ((unit.matches.length || 1) * 1.5))));
  return (
    <div ref={ref} className="v9-poster flex-1 min-h-0 min-w-0 flex flex-col">
      <div className="v9-zoom w-full flex flex-col items-center">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{unit.label}</h1>
      <div className="v9-poster-wide w-full gap-1">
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
      ) : !unit.matches.length && unit.undated > 0 ? (
        <div className="flex-1 grid place-items-center text-center px-4">
          <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-2xl outline-none" style={{ color: 'var(--ink-heading)' }}><span className="sr-only">{unit.label}, </span>{shared('schedule.noTimes')}</h1>
        </div>
      ) : <div key={unit.key} className="flex-1 min-h-0 flex flex-col">{season.format === 'league' && unit.matches.some((m) => m.groupId) ? <ScheduleDivisions unit={unit} /> : <Poster unit={unit} />}</div>}
      {unit && unit.byes.length > 0 && <p className="mt-4 px-4 text-[14px] shrink-0 text-center" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
    </div>
  );
}
