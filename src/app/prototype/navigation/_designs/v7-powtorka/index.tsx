'use client';

// v7 Powtórka: the season as a replay. The bar at the bottom is the whole season; the playhead is the
// moment the whole site shows (the table as it stood, the matches still ahead, the records of that
// day). The camera chooses what to look at. Dragging is live; "na żywo" comes back to now.

import { FastForward, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { SeasonAt, useMyTeam, useNow, useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { useEscapeUp, useFocusOnMove, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import type { Place } from '../../_shared/places';
import { TeamCrest } from '../../_shared/pieces/basics';
import { eventIndex } from '../../_shared/season/cut';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { t as shared } from '../../_shared/text';
import { buildAxis, type Axis } from './axis';
import { Bar, type Mapping } from './Bar';
import { Camera, LivePill, You, useShots } from './Camera';
import { Moment } from './Moment';
import { pl } from './pl';
import { MovingTables } from './Tables';
import './powtorka.css';

const OWN_FRAME = new Set(['card-game', 'caster']);
const SPEEDS = [1, 4, 16];
/** A whole season at 1×, in seconds. */
const SEASON_SECONDS = 90;
const MINUTE = 60_000;

export default function Powtorka() {
  return <DesignMessages ns="v7" messages={pl}><Replay /></DesignMessages>;
}

function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 767px)');
    const set = () => setNarrow(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return narrow;
}

function Screen({ place, axis, focus }: { place: Place; axis: Axis; focus: string | null }) {
  if (place.kind === 'start') return <Moment axis={axis} />;
  if (place.kind === 'tables') return <MovingTables focus={focus} />;
  if (place.kind === 'group') return <MovingTables only={place.id} focus={focus} />;
  return <PlaceScreen place={place} />;
}

function Replay() {
  const t = useTranslations('v7');
  const nav = useNav();
  const season = useSeason();
  const mine = useMyTeam();
  const now = useNow(1000);
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const ref = useFocusOnMove<HTMLElement>();
  const axis = useMemo(() => buildAxis(season), [season]);
  useEscapeUp();
  usePickerCorner('top-right', narrow ? 56 : 10, 10);

  // The moment: null follows the present.
  const urlAt = (() => { const q = Number(nav.query('at')); return Number.isFinite(q) && q > 0 ? q : null; })();
  const [at, setAt] = useState<number | null>(urlAt);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [mineOn, setMineOn] = useState(false);
  const shown = at === null ? now : Math.min(at, now);

  // The address keeps the moment across moves; back and forward bring their own.
  useEffect(() => {
    if (nav.direction === 'back' || nav.direction === 'forward') { setAt(urlAt); return; }
    if (at !== null && urlAt === null) nav.setQuery({ at: String(Math.round(at)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [nav.moves]);
  const commit = useCallback((v: number | null) => { nav.setQuery({ at: v === null ? null : String(Math.round(v)) }); }, [nav]);

  // The playhead moves every frame by itself; the rest of the page follows a few times a second.
  const head = useRef<{ move: (t: number) => void } | null>(null);
  const lastSet = useRef(0);
  const setLater = useCallback((v: number | null, force = false) => {
    const ts = performance.now();
    if (force || ts - lastSet.current > 110) { lastSet.current = ts; setAt(v); }
  }, []);
  const scrub = useCallback((v: number, done: boolean) => {
    setPlaying(false);
    const next = v >= now - MINUTE ? null : Math.max(axis.start, v);
    head.current?.move(next ?? now);
    setLater(next, done);
    if (done) commit(next);
  }, [now, axis.start, commit, setLater]);

  // Playing: the playhead runs along the bar at a steady pace.
  const playRef = useRef({ at: shown, last: 0 });
  playRef.current.at = shown;
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const step = (ts: number) => {
      const dt = (ts - last) / 1000;
      last = ts;
      const u = axis.u(playRef.current.at) + (dt * speed) / SEASON_SECONDS;
      const v = axis.t(u);
      if (v >= now - MINUTE) { setAt(null); setPlaying(false); commit(null); return; }
      playRef.current.at = v;
      head.current?.move(v);
      setLater(v);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, axis, now, commit, setLater]);
  // Pausing settles the moment where the playhead is and writes it into the address.
  const paused = useRef(playing);
  useEffect(() => {
    if (paused.current && !playing && at !== null) { setAt(playRef.current.at); commit(playRef.current.at); }
    paused.current = playing;
  }, [playing, at, commit]);

  // The screen follows the moment in steps between events, a little behind the playhead when it is busy.
  const quantized = useMemo(() => {
    if (at === null) return null;
    const i = eventIndex(season.world.events, shown);
    return Math.max(axis.start, season.world.events[i - 1] ?? shown, shown - (shown % (10 * MINUTE)));
  }, [at, shown, season.world.events, axis.start]);
  const moment = useDeferredValue(quantized);
  const markAt = quantized ?? now;

  // A match opens the bar into its games; a team or player is followed.
  const watched = nav.place.kind === 'match' ? season.match(nav.place.id) : null;
  const zoom = watched && watched.start <= now && (season.world.matchById.get(watched.id)?.games.length ?? 0) > 0 ? watched : null;
  const followTeam = nav.place.kind === 'team' ? season.team(nav.place.id) : nav.place.kind === 'player' ? season.team(nav.place.team) : mineOn ? mine : null;
  const followPlayer = nav.place.kind === 'player' ? season.player(nav.place.team, nav.place.id) : null;
  const map: Mapping = useMemo(() => {
    if (!zoom) return { u: axis.u, t: axis.t };
    const s = zoom.start - 8 * MINUTE;
    const e = Math.min(now, zoom.end) + 8 * MINUTE;
    return { u: (v: number) => Math.min(1, Math.max(0, (v - s) / (e - s))), t: (u: number) => s + u * (e - s) };
  }, [zoom, axis, now]);

  // Jumps: to the end of the previous or next match, the previous or next day.
  const ends = useMemo(() => axis.markers.map((x) => x.m.end).filter((x) => x <= now).sort((a, b) => a - b), [axis, now]);
  const jump = (dir: 1 | -1, days = false) => {
    if (days) { const d = axis.dayAt(shown); const i = d ? axis.days.indexOf(d) : -1; const list = axis.days.filter((x) => x.matches.length); const j = dir > 0 ? list.find((x) => x.start > (d?.start ?? shown)) : [...list].reverse().find((x) => x.end <= (d?.start ?? shown)); scrub(j ? Math.min(now, j.end - 1) : dir > 0 ? now : axis.start, true); void i; return; }
    const target = dir > 0 ? ends.find((x) => x > shown + 1000) : [...ends].reverse().find((x) => x < shown - 1000);
    scrub(target ?? (dir > 0 ? now : axis.start), true);
  };
  const shots = useShots();
  useShortcuts([
    { keys: ' ', label: playing ? t('pause') : t('play'), run: () => { if (at === null) setAt(axis.start); setPlaying(!playing); } },
    { keys: 'ArrowLeft', label: t('prev'), run: () => jump(-1) },
    { keys: 'ArrowRight', label: t('next'), run: () => jump(1) },
    { keys: 'PageUp', label: t('prevDay'), run: () => jump(-1, true) },
    { keys: 'PageDown', label: t('nextDay'), run: () => jump(1, true) },
    { keys: 'Home', label: t('start'), run: () => scrub(axis.start, true) },
    { keys: 'l', label: t('goLive'), run: () => scrub(now, true) },
    { keys: ']', label: t('speed', { n: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] }), run: () => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]) },
    ...shots.map((s) => ({ keys: s.key, label: s.label, run: () => nav.go(s.to) })),
    { keys: 'Escape', label: shared('shortcuts.up'), hidden: true, run: () => { nav.up(); } },
  ], [playing, at === null, speed, shots.length]);

  if (OWN_FRAME.has(nav.place.kind)) return <main><PlaceScreen place={nav.place} /></main>;
  const live = at === null;
  const follow = followTeam ? { name: followPlayer?.name ?? followTeam.name, logo: <TeamCrest team={followTeam} size={20} />, letGo: (followPlayer ? followTeam.place : { kind: 'teams' }) as Place } : null;
  const focus = followTeam?.id ?? null;
  const screen = <Screen place={nav.place} axis={axis} focus={focus} />;
  const controls = (
    <div className="flex items-center gap-0.5 shrink-0">
      <button type="button" onClick={() => jump(-1)} aria-label={t('prev')} className="v7-btn"><SkipBack className="w-4 h-4" aria-hidden /></button>
      <button type="button" onClick={() => { if (at === null) setAt(axis.start); setPlaying(!playing); }} aria-label={playing ? t('pause') : t('play')} aria-keyshortcuts="Space" className="v7-btn v7-btn-main">{playing ? <Pause className="w-5 h-5" aria-hidden /> : <Play className="w-5 h-5" aria-hidden />}</button>
      <button type="button" onClick={() => { if (at === null) { const m = season.liveMatch ?? season.nextMatch; if (m) nav.go(m.place); } else jump(1); }} aria-label={t('next')} className="v7-btn"><SkipForward className="w-4 h-4" aria-hidden /></button>
      <button type="button" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={t('speed', { n: speed })} className="v7-btn w-auto px-2 text-[12px] font-bold tabular-nums gap-1"><FastForward className="w-3.5 h-3.5" aria-hidden />{speed}×</button>
    </div>
  );
  const liveButton = (
    <button type="button" onClick={() => scrub(now, true)} aria-pressed={live} className={cn('v7-live shrink-0 flex items-center gap-1.5 h-8 px-2.5 text-[13px] font-bold whitespace-nowrap', live && 'v7-live-on')}>
      <span aria-hidden className="w-2 h-2 rounded-full" style={{ background: live ? 'var(--live)' : 'var(--line-strong)' }} />{t('live')}
    </button>
  );
  const bar = <Bar axis={axis} map={map} at={shown} now={now} live={live} vertical={narrow} focus={focus} zoom={zoom} onScrub={scrub} markAt={markAt} control={head} />;
  return (
    <div className={cn('v7-root', reduced && 'v7-reduced')} style={{ color: 'var(--ink)' }}>
      <main ref={ref} className="fixed z-[1] min-h-0" style={narrow ? { top: 0, left: 0, right: 48, bottom: 96 } : { top: 0, left: 0, right: 0, bottom: 'calc(136px * var(--v7-z))' }}>
        <div key={`${nav.moves}`} className="v7-in h-full min-h-0">
          {moment === null ? screen : <SeasonAt at={moment}>{screen}</SeasonAt>}
        </div>
      </main>
      {narrow ? (
        <>
          <div className="v7-strip fixed right-0 top-0 z-[20] w-12" style={{ bottom: 96, ['--v7-top' as string]: '0px' }}><div className="absolute inset-y-3 inset-x-0">{bar}</div></div>
          <div className="v7-deck fixed inset-x-0 bottom-0 z-[20] h-24 flex flex-col">
            <div className="flex items-center gap-1 h-12 px-2 min-w-0">{controls}{liveButton}<span className="ml-auto flex items-center gap-1 min-w-0"><You compact mineOn={mineOn} onMine={() => setMineOn(!mineOn)} /></span></div>
            <div className="h-12 px-1 overflow-x-auto nav-noscroll flex items-center gap-1"><LivePill compact /><Camera follow={follow} className="shrink-0" /></div>
          </div>
        </>
      ) : (
        <div className="v7-deck v7-zoom fixed inset-x-0 bottom-0 z-[20] h-[136px] flex flex-col">
          <div className="flex items-center gap-2 h-11 px-4 min-w-0">
            <Camera follow={follow} className="flex-1 overflow-x-auto nav-noscroll" />
            <LivePill />
            <You mineOn={mineOn} onMine={() => setMineOn(!mineOn)} />
          </div>
          <div className="flex-1 flex items-center gap-3 px-4 pb-2 min-h-0">
            {controls}
            <div key={zoom?.id ?? 'season'} className={cn('relative flex-1 h-[78px] min-w-0', zoom && 'v7-open')}>{bar}</div>
            {liveButton}
          </div>
        </div>
      )}
    </div>
  );
}
