'use client';

// The replay bar: chapters, days, every match as a mark, the records that fell as diamonds, the
// future greyed out, and the playhead. Dragging is live. A match being watched opens the bar into
// its games. Horizontal on a desk, vertical along the right edge of a phone.

import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { TeamCrest } from '../../_shared/pieces/basics';
import { clockText } from '../../_shared/pieces/matches';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Axis, Marker } from './axis';

export interface Mapping { u: (t: number) => number; t: (u: number) => number }

export interface BarProps {
  axis: Axis;
  map: Mapping;
  at: number;
  now: number;
  live: boolean;
  vertical?: boolean;
  focus: string | null;
  zoom: SeasonMatch | null;
  onScrub: (t: number, done: boolean) => void;
}

const markColor = (m: SeasonMatch, at: number, focus: string | null): { bg: string; dim: boolean; hollow: boolean } => {
  const mine = !focus || m.a === focus || m.b === focus;
  const past = m.end <= at;
  const live = m.start <= at && m.end > at;
  if (live) return { bg: 'var(--live)', dim: !mine, hollow: false };
  if (!past) return { bg: 'var(--line-strong)', dim: !mine, hollow: true };
  if (focus && mine) return { bg: m.winnerId === focus ? 'var(--win)' : m.winnerId ? 'var(--loss)' : '#e0a03c', dim: false, hollow: false };
  return { bg: 'color-mix(in srgb, var(--ink) 72%, transparent)', dim: !mine, hollow: false };
};

function useLength<T extends HTMLElement>(vertical?: boolean): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [len, setLen] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setLen(vertical ? el.clientHeight : el.clientWidth);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vertical]);
  return [ref, len];
}

/** One day's matches, readable, where the pointer or the playhead is. */
function Peek({ markers, at, vertical, pos }: { markers: Marker[]; at: number; vertical?: boolean; pos: number }) {
  const season = useSeason();
  if (!markers.length) return null;
  const d = words(markers[0].m.at ?? markers[0].m.start, season.zone);
  return (
    <div className={cn('v7-peek absolute z-[3] pointer-events-none w-[300px] px-3 py-2', vertical ? 'right-full mr-3' : 'bottom-full mb-2')}
      style={vertical ? { top: Math.max(8, pos - 60) } : { left: `clamp(0px, calc(${pos}px - 150px), calc(100% - 300px))` }}>
      <p className="text-[12px] tabular-nums first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{d.weekdayLong} {d.dateLong}</p>
      <ul className="mt-1 grid gap-1">
        {markers.slice(0, 8).map(({ m }) => {
          const done = m.end <= at;
          const live = m.start <= at && !done;
          const w = words(m.at ?? m.start, season.zone);
          return (
            <li key={m.id} className="flex items-center gap-1.5 text-[12.5px] min-w-0">
              <TeamCrest team={season.team(m.a)} size={16} />
              <span className={cn('min-w-0 flex-1 truncate text-right', done && m.winnerId === m.a && 'font-bold')}>{season.team(m.a)?.name ?? '?'}</span>
              <span className="w-10 text-center font-bold tabular-nums" style={{ color: live ? 'var(--live)' : 'var(--ink-heading)' }}>{done ? `${m.scoreA}:${m.scoreB}` : w.time}</span>
              <span className={cn('min-w-0 flex-1 truncate', done && m.winnerId === m.b && 'font-bold')}>{season.team(m.b)?.name ?? '?'}</span>
              <TeamCrest team={season.team(m.b)} size={16} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Bar({ axis, map, at, now, live, vertical, focus, zoom, onScrub }: BarProps) {
  const t = useTranslations('v7');
  const season = useSeason();
  const [track, len] = useLength<HTMLDivElement>(vertical);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const uNow = map.u(now);
  const uAt = map.u(at);
  const fromPointer = (e: React.PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    const u = vertical ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    return Math.min(uNow, Math.max(0, u));
  };
  const peekDay = useMemo(() => {
    const u = drag ? uAt : hover;
    if (u === null || zoom) return [];
    const day = axis.dayAt(map.t(u));
    return day ? axis.markers.filter((x) => x.day === day) : [];
  }, [hover, drag, uAt, zoom, axis, map]);
  const w = words(at, season.zone);
  const px = (u: number) => u * len;
  const pos = (u: number): React.CSSProperties => (vertical ? { transform: `translateY(${px(u)}px)` } : { transform: `translateX(${px(u)}px)` });
  const months = useMemo(() => {
    const out: { u: number; label: string }[] = [];
    let last = '';
    for (const d of axis.days) { const m = words(d.start, season.zone).month; if (m !== last) { last = m; out.push({ u: axis.u(d.start), label: m.split(' ')[0] }); } }
    return out;
  }, [axis, season.zone]);
  return (
    <div className={cn('relative', vertical ? 'h-full w-full' : 'h-full w-full')}>
      {(hover !== null || drag) && <Peek markers={peekDay} at={at} vertical={vertical} pos={px(drag ? uAt : hover ?? uAt)} />}
      <div ref={track} role="slider" tabIndex={0} aria-label={t('bar')} aria-valuemin={axis.start} aria-valuemax={now} aria-valuenow={at} aria-valuetext={`${w.weekdayLong} ${w.dateLong}, ${w.time}`} aria-orientation={vertical ? 'vertical' : 'horizontal'}
        className="v7-track absolute inset-0 touch-none select-none outline-none"
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(true); onScrub(map.t(fromPointer(e)), false); }}
        onPointerMove={(e) => { const u = fromPointer(e); if (drag) onScrub(map.t(u), false); if (e.pointerType === 'mouse') setHover(u); }}
        onPointerUp={(e) => { if (drag) { setDrag(false); onScrub(map.t(fromPointer(e)), true); } }}
        onPointerLeave={() => setHover(null)}
        onPointerCancel={() => setDrag(false)}>
        {/* What has not happened yet. */}
        <span aria-hidden className="v7-future absolute" style={vertical ? { left: 0, right: 0, top: px(uNow), bottom: 0 } : { top: 0, bottom: 0, left: px(uNow), right: 0 }} />
        {!zoom && (
          <>
            {axis.chapters.map((c) => (
              <span key={c.id} className={cn('v7-chapter absolute truncate', vertical ? 'left-0 w-full' : 'top-0 h-[18px]')} style={vertical ? { top: px(c.u0), height: px(c.u1 - c.u0) } : { left: px(c.u0), width: px(c.u1 - c.u0) }}>
                {!vertical && <span className="px-1.5 text-[11px] leading-[18px]">{c.kind === 'registration' ? t('chapters.registration') : c.name}</span>}
              </span>
            ))}
            {!vertical && months.map((m) => <span key={m.label + m.u} className="absolute bottom-0 h-[18px] pl-1 text-[11px] leading-[18px] tabular-nums" style={{ left: px(m.u), color: 'var(--ink-muted)', borderLeft: '1px solid var(--line-strong)' }}>{m.label}</span>)}
            {axis.markers.map((x) => {
              const c = markColor(x.m, at, focus);
              const size = Math.max(2, Math.min(7, (x.day.u1 - x.day.u0) * len / Math.max(1, x.day.matches.length) - 2));
              return (
                <span key={x.m.id} aria-hidden className="v7-mark absolute" style={{
                  ...(vertical ? { left: 8, right: 8, height: size, top: px(x.u) - size / 2 } : { top: 28, bottom: 28, width: size, left: px(x.u) - size / 2 }),
                  background: c.hollow ? 'transparent' : c.bg, boxShadow: c.hollow ? `inset 0 0 0 1px ${c.bg}` : undefined, opacity: c.dim ? 0.18 : 1,
                }} />
              );
            })}
            {axis.records.filter((r) => r.at <= now).map((r, i) => (
              <span key={i} aria-hidden title={t('record', { label: r.label.toLowerCase() })} className="v7-diamond absolute" style={vertical ? { left: 2, top: px(r.u) - 3 } : { top: 17, left: px(r.u) - 3 }} />
            ))}
          </>
        )}
        {!zoom && axis.deadline > 0 && axis.deadline < 1 && <span aria-hidden className="absolute" style={vertical ? { left: 0, right: 0, top: px(axis.deadline), height: 2, background: 'var(--mark)' } : { top: 18, bottom: 18, left: px(axis.deadline), width: 2, background: 'var(--mark)' }} title={t('deadline')} />}
        {zoom && <Games m={zoom} map={map} len={len} at={at} now={now} vertical={vertical} />}
        <span aria-hidden className={cn('v7-head absolute pointer-events-none', vertical ? 'left-0 right-0 top-0 h-[2px]' : 'top-0 bottom-0 left-0 w-[2px]', live && 'v7-head-live')} style={pos(uAt)}>
          {!vertical && <span className="v7-head-label absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[12px] font-bold tabular-nums">{live ? t('live') : `${w.weekday} ${w.dateShort}, ${w.time}`}</span>}
        </span>
      </div>
      {vertical && drag && <span aria-hidden className="v7-thumb-date fixed right-[58px] z-[40] pointer-events-none whitespace-nowrap font-logik-extended-bold tabular-nums" style={{ top: `calc(${px(uAt)}px + var(--v7-top, 0px) - 24px)` }}>{w.weekday} {w.dateShort}<span className="block text-[15px] font-normal opacity-75">{w.time}</span></span>}
    </div>
  );
}

/** A match's games along the opened bar: their length, who won, the kills. */
function Games({ m, map, len, at, now, vertical }: { m: SeasonMatch; map: Mapping; len: number; at: number; now: number; vertical?: boolean }) {
  const t = useTranslations('v7');
  const season = useSeason();
  const games = season.world.matchById.get(m.id)?.games ?? [];
  return (
    <div className="v7-games absolute inset-0">
      {games.filter((g) => g.start <= now).map((g) => {
        const a = map.u(g.start) * len;
        const b = map.u(Math.min(g.end, now)) * len;
        const seen = g.end <= at;
        const won = seen ? (g.radiantWin ? g.radiant : g.dire) : null;
        const kills = m.a === g.radiant ? `${g.radiantKills}:${g.direKills}` : `${g.direKills}:${g.radiantKills}`;
        return (
          <span key={g.id} className="v7-game absolute flex items-center gap-2 overflow-hidden px-2 text-[12px]"
            style={vertical ? { left: 4, right: 4, top: a, height: b - a } : { top: 20, bottom: 20, left: a, width: b - a }}>
            {!vertical && <><b>{t('game', { n: g.number })}</b><span className="tabular-nums opacity-80">{clockText(Math.round((Math.min(g.end, now) - g.start) / 1000))}</span>{seen && <><TeamCrest team={season.team(won)} size={16} /><span className="tabular-nums">{kills}</span></>}</>}
          </span>
        );
      })}
    </div>
  );
}
