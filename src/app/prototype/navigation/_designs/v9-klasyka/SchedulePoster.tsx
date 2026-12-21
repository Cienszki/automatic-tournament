'use client';

// Terminarz, "Plakat" (WP-76, the owner's choice in WP-79; WP-82 round 7): a step of the schedule as
// a fixtures poster that fills the window, on a computer and on a phone alike. The steps are the
// folder tabs the frame draws above the page (Selectors.tsx, PageTabs), so the poster never repeats
// their name: a round's title is its dates, a column of the calendar's (whose tab is its dates) is
// its stage. Every match carries its own day quietly, its group or playoff stage, a live match is the
// loudest thing on the page with its score and the stream, and a caster may claim an open match.

import { Mic } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import { useCastable } from '../../_shared/pieces/casters';
import { TwitchIcon } from '../../_shared/pieces/links';
import { useLiveGame, useSideName } from '../../_shared/pieces/matches';
import { roundName } from '../../_shared/season/rounds';
import type { Season, SeasonMatch, Unit } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { rangeLong } from '../../_shared/season/units';
import { t as shared } from '../../_shared/text';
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

/**
 * The poster's title, which the tab above does not already say: a round's dates ("20–26 października"),
 * or, for a column of the calendar (its tab is its dates), its stage ("Faza grupowa", "Playoffy").
 */
export function posterTitle(season: Season, u: Unit): string | null {
  if (season.format === 'mmr-limited') {
    const stages = [...new Set(u.matches.map((m) => (m.stageKind === 'bracket' ? shared('schedule.playoffs') : shared('schedule.groupStage'))))];
    return stages.join(' · ') || null;
  }
  const times = u.matches.map((m) => m.at).filter((x): x is number => x !== null);
  return times.length ? rangeLong(Math.min(...times), Math.max(...times), season.zone) : null;
}

/** A match's group or playoff stage, in plain words; nothing when the tab already says it (a Swiss round). */
export function stageOf(season: Season, m: SeasonMatch): string | null {
  if (m.stageKind === 'bracket') return roundName(m, season);
  if (season.format === 'swiss') return null;
  return m.groupId && season.has.groups ? season.world.groupById.get(m.groupId)?.name ?? null : null;
}

const won = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m[side] && m.winnerId === m[side];
const lost = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m.winnerId && m.winnerId !== m[side];
/** Winners in the theme's colour, losers greyed, a match to come in plain text, a live one bright. */
const inkOf = (m: SeasonMatch, side: 'a' | 'b') =>
  won(m, side) ? 'var(--mark)' : lost(m, side) ? 'var(--ink-muted)' : m.status === 'live' ? 'var(--ink-title)' : 'color-mix(in srgb, var(--ink) 80%, transparent)';

const QUIET = 'text-[12px] tabular-nums leading-tight whitespace-nowrap';
const ACT = 'relative z-[1] inline-flex items-center gap-1.5 font-bold hover:underline underline-offset-4 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm';

/** "Na żywo · gra 2", in the theme's live colour. */
function LiveLabel({ m, size = 13 }: { m: SeasonMatch; size?: number }) {
  const t = useTranslations('v9');
  const game = useLiveGame(m);
  return (
    <span className="inline-flex items-center gap-2 font-bold uppercase tracking-[0.14em] whitespace-nowrap" style={{ color: 'var(--live)', fontSize: size }}>
      <LiveDot className="!w-2.5 !h-2.5" />{game ? t('plakat.liveGame', { n: game.number }) : shared('common.live')}
    </span>
  );
}

/** Under the score or the time: the day, the stage, the format, and what a visitor can do there. */
function Meta({ m, centred }: { m: SeasonMatch; centred?: boolean }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const { tournament } = useTournament();
  const castable = useCastable();
  const w = m.at === null ? null : words(m.at, season.zone);
  const stage = stageOf(season, m);
  const extra = m.kind === 'tiebreak' ? shared('schedule.extra') : m.kind === 'rematch' ? shared('schedule.rematch') : null;
  const cast = castable(m) === 'claim';
  if (m.status === 'live') {
    return (
      <span className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', centred && 'justify-center')}>
        {tournament?.twitchUrl && (
          <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" className={cn(ACT, 'text-[13px] px-3 py-1 rounded-full hover:no-underline hover:bg-[var(--wash)]')}
            style={{ color: 'var(--ink-title)', boxShadow: 'inset 0 0 0 1px var(--live)' }}><TwitchIcon width={14} height={14} />{t('plakat.watch')}</a>
        )}
        {stage && <span className={QUIET} style={{ color: 'var(--ink-muted)' }}>{stage}</span>}
      </span>
    );
  }
  const parts = [w ? `${w.weekday} ${w.date}` : null, stage, extra,
    m.status !== 'done' ? shared('common.bo', { n: m.bestOf }) : null, m.forfeit ? shared('common.walkover').toLowerCase() : null].filter(Boolean);
  return (
    <span className={cn('flex flex-wrap items-center gap-x-3 gap-y-0.5', centred && 'justify-center')}>
      <span className={QUIET} style={{ color: 'var(--ink-muted)' }}>{parts.join(' · ')}</span>
      {cast && <PlaceLink to={{ kind: 'caster' }} query={{ match: m.slug }} className={cn(ACT, 'text-[12px]')} style={{ color: 'var(--mark)' }}><Mic className="w-3.5 h-3.5" aria-hidden />{t('plakat.cast')}</PlaceLink>}
    </span>
  );
}

/** The score, or the time; a live score the largest thing on the page. */
function Middle({ m, size }: { m: SeasonMatch; size: number }) {
  const season = useSeason();
  if (m.scoreA !== null && m.scoreB !== null) {
    const live = m.status === 'live';
    const c = (s: 'a' | 'b') => (live ? 'var(--ink-title)' : won(m, s) ? 'var(--mark)' : 'var(--ink-muted)');
    return (
      <span className="font-logik-extended-bold tabular-nums whitespace-nowrap leading-none" style={{ fontSize: live ? size * 1.2 : size }}>
        <span style={{ color: c('a') }}>{m.scoreA}</span><span className="mx-[.18em]" style={{ color: 'var(--ink-muted)' }}>:</span><span style={{ color: c('b') }}>{m.scoreB}</span>
      </span>
    );
  }
  if (m.at === null) return <span className="text-[12px] uppercase tracking-[0.12em] text-center" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.toBeSet')}</span>;
  return <span className="font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: size * 0.8, color: 'color-mix(in srgb, var(--ink) 80%, transparent)' }}>{words(m.at, season.zone).time}</span>;
}

// -- The poster ------------------------------------------------------------------------------------

/**
 * One match across the poster: names, crests, the score or time between them, and under it the day,
 * the stage and the format. The row is one link to the match's sheet; "Oglądaj" and "Castuj" stand on it.
 * `narrow` (a phone): the line of facts above the pair, smaller crests, names on up to two lines.
 */
function PosterLine({ m, size, narrow }: { m: SeasonMatch; size: number; narrow: boolean }) {
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const live = m.status === 'live';
  const dim = (s: 'a' | 'b') => ({ opacity: lost(m, s) ? 0.6 : 1 });
  const name = (s: 'a' | 'b', text: string) => (
    <FitText text={text} max={narrow ? 13 : Math.round(size * 0.5)} min={narrow ? 9 : 15} lines={narrow ? 2 : 1}
      className={cn('font-logik-extended-bold uppercase', narrow ? 'text-center' : s === 'a' && 'text-right')} style={{ color: inkOf(m, s) }} />
  );
  const link = <PlaceLink to={m.place} aria-label={`${a.text} – ${b.text}`} className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]" />;
  const layer = 'relative pointer-events-none [&_a]:pointer-events-auto';
  if (narrow) {
    // A phone: the facts above, each team its crest over its name, the score or time between them.
    return (
      <div className={cn('v9-pl relative px-1 py-3 transition-colors hover:bg-[var(--wash)]', live && 'v9-pl-live')}>
        {link}
        <span className={cn(layer, 'flex flex-col items-center gap-1.5 mb-2')}>
          {live && <LiveLabel m={m} size={12} />}
          <Meta m={m} centred />
        </span>
        <div className={cn(layer, 'grid items-start gap-x-2')} style={{ gridTemplateColumns: 'minmax(0,1fr) 84px minmax(0,1fr)' }}>
          {(['a', 'b'] as const).map((s) => (
            <span key={s} className={cn('min-w-0 flex flex-col items-center gap-1.5', s === 'b' && 'col-start-3 row-start-1')} style={dim(s)}>
              <TeamCrest team={(s === 'a' ? a : b).team} size={34} />
              {name(s, (s === 'a' ? a : b).text)}
            </span>
          ))}
          <span className="col-start-2 row-start-1 self-center flex justify-center pb-4"><Middle m={m} size={live ? 24 : 22} /></span>
        </div>
      </div>
    );
  }
  const mid = Math.max(190, Math.round(size * 3));
  return (
    <div className={cn('v9-pl relative rounded-md px-4 py-2 transition-colors hover:bg-[var(--wash)]', live && 'v9-pl-live')} style={{ minHeight: size * (live ? 1.9 : 1.45) }}>
      {link}
      <div className={cn(layer, 'grid items-center gap-x-3')} style={{ gridTemplateColumns: `minmax(0,1fr) ${size}px ${mid}px ${size}px minmax(0,1fr)`, minHeight: size * (live ? 1.8 : 1.3) }}>
        <span className="min-w-0" style={dim('a')}>{name('a', a.text)}</span>
        <span style={dim('a')}><TeamCrest team={a.team} size={size} /></span>
        <span className="flex flex-col items-center justify-center gap-1.5 min-w-0">
          {live && <LiveLabel m={m} />}
          <Middle m={m} size={size * 0.62} />
          <Meta m={m} centred />
        </span>
        <span style={dim('b')}><TeamCrest team={b.team} size={size} /></span>
        <span className="min-w-0" style={dim('b')}>{name('b', b.text)}</span>
      </div>
    </div>
  );
}

/**
 * The room the poster has: from its top to the bottom of the window, in its own (unzoomed) pixels, and
 * the frame's large-window zoom (`--v9-z`, klasyka.css). Measured from the window, not from the poster,
 * so the rows never grow the page they are sized to fill. 640 px and 1 until the page has drawn.
 */
function useRoom(ref: React.RefObject<HTMLElement>): { h: number; z: number } {
  const [room, setRoom] = useState({ h: 640, z: 1 });
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const z = parseFloat(getComputedStyle(el).getPropertyValue('--v9-z')) || 1;
      const h = Math.round((window.innerHeight - el.getBoundingClientRect().top) / z);
      setRoom((r) => (r.h === h && r.z === z ? r : { h, z }));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref]);
  return room;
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
      <div className="v9-poster-wide w-full max-w-[1240px] grid gap-1">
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
    <div className="v9-sched v9-fill pb-5 flex flex-col">
      {!unit ? null : unit.pending ? (
        <div className="flex-1 grid place-items-center text-center px-4">
          <div>
            <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-2xl outline-none" style={{ color: 'var(--ink-heading)' }}><span className="sr-only">{unit.label}, </span>{shared('schedule.pendingTitle')}</h1>
            <p className="mt-2" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.pending', { n: unit.pending + 1, prev: unit.pending })}</p>
          </div>
        </div>
      ) : <div key={unit.key} className="flex-1 min-h-0 flex flex-col"><Poster unit={unit} /></div>}
      {unit && unit.byes.length > 0 && <p className="mt-4 px-4 text-[14px] shrink-0 text-center" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
    </div>
  );
}
