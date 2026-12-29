'use client';

// A match in the Swiss chart, the LAN and every playoff bracket: one component, seven shapes to choose
// from (WP-90 round 8). The box takes `head + 2 rows + 3 px` in every shape; `edgeOf` says
// where its outline stands at a height, so the connecting lines reach it. Styles in screens/box.css.

import React, { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';
import { teamColor } from '../fixtures/crests';
import { PlaceLink } from '../nav';
import type { Place } from '../places';
import type { Team } from '../season/world';
import { t } from '../text';
import { FitText, LiveDot, TeamCrest } from './basics';
import { CrestFill } from './crestTile';
import '../screens/box.css';

/** The owner's choice (2026-12-30), the cut corners. The six others stay here until the round ends. */
export const CUT: number = 6;
export const DUEL = 3;
export const BoxShape = createContext(1);

/** How much a shape cuts off the box: its slant, its point, its corner. */
const slantOf = (h: number) => Math.round(h * Math.tan((16 * Math.PI) / 180));
const pointOf = (h: number) => Math.round(Math.min(18, h * 0.2));
const cornerOf = (h: number) => Math.round(Math.max(8, Math.min(14, h * 0.15)));

/** How far inside the box its outline stands at the height `f` (0 top, 1 bottom), on the left and on the right. */
export function edgeOf(shape: number, h: number, f: number): { left: number; right: number } {
  // The slanted box leans a little into the gap on both sides, to leave the names their width.
  if (shape === 1) return { left: slantOf(h) * (0.65 - f), right: slantOf(h) * (f - 0.35) };
  if (shape === 5) { const k = Math.abs(2 * f - 1); return { left: pointOf(h) * 0.55 * (1 - k), right: pointOf(h) * k }; }
  return { left: 0, right: 0 };
}
/** The poster's crest, over two lines of a name. */
const crestOf = (row: number) => Math.round(Math.min(row * 0.8, 50));
/** The middle of a side's row from the top of the box (its head not counted); the poster has one line for both. */
export const rowMiddle = (shape: number, row: number, side: 0 | 1) => (shape === DUEL ? row + 1.5 : side ? row * 1.5 + 3 : row / 2);

export interface BoxSide {
  id: string | null;
  team?: Team | null;
  won?: boolean;
  lost?: boolean;
  score?: number | null;
  /** Without a score: the date or the time at the row's end. */
  when?: string;
  /** What stands in a place without a team, and in its crest's place. */
  open?: React.ReactNode;
  mark?: React.ReactNode;
  /** Where the team's qualifier ended, after its last match. */
  end?: { text: string; lan: boolean } | null;
  /** The team whose road is lit. */
  lit?: boolean;
  onEnter?: () => void;
}

interface Props extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  sides: readonly BoxSide[];
  row: number;
  font: number;
  /** The rows of a tiebreak stand closer. */
  gap?: number;
  heading?: boolean;
  /** Over the box: the date and the format. The poster writes them between the teams. */
  head?: { height: number; when: string; bo: string } | null;
  day?: string;
  time?: string;
  live?: boolean;
  final?: boolean;
  away?: boolean;
  /** Tied to the match under the pointer: its teams come from here or go here. */
  near?: boolean;
  to?: Place | null;
}

function Side({ s, i, row, font, heading, duel, slant }: { s: BoxSide; i: number; row: number; font: number; heading: boolean; duel: boolean; slant?: { left: number; right: number } }) {
  const tile = Math.round(row * 0.94);
  const crest = duel ? crestOf(row) : Math.round(row * 0.68);
  const name = heading ? 'font-logik-extended-bold uppercase tracking-tight' : 'font-semibold leading-tight';
  return (
    <span className="mb-side" data-i={i} data-won={s.won ? '' : undefined} data-lost={s.lost ? '' : undefined} data-lit={s.lit ? '' : undefined} data-empty={s.team ? undefined : ''}
      style={slant && { paddingLeft: slant.left, paddingRight: slant.right + 7 }} onMouseEnter={s.onEnter}>
      <span className="mb-crest">{slant && s.team ? <span className="mb-tile" style={{ width: tile, height: row, background: teamColor(s.team) }}><CrestFill team={s.team} w={tile} h={row} /></span> : s.team ? <TeamCrest team={s.team} size={crest} /> : <span className="mb-open" style={{ width: crest, height: crest }}>{s.mark}</span>}</span>
      <span className="mb-name">
        {s.team ? <FitText text={s.team.name} max={font} min={8.5} lines={row >= 27 ? 2 : 1} className={name} /> : s.open ?? <span className="sr-only">{t('match.teamsUnknown')}</span>}
      </span>
      {!duel && (s.score !== null && s.score !== undefined ? <span className="mb-score font-logik-extended-bold" style={{ fontSize: font + 3 }}>{s.score}</span> : s.when ? <span className="mb-when">{s.when}</span> : null)}
      {s.end && <span className="mb-end" data-lan={s.end.lan ? '' : undefined}>{s.end.text}</span>}
    </span>
  );
}

export function MatchBox({ sides, row, font, gap = 3, heading = false, head, day, time, live, final, away, near, to, className, style, ...rest }: Props) {
  const shape = useContext(BoxShape);
  const duel = shape === DUEL && sides.length === 2;
  const body = sides.length * row + (sides.length - 1) * gap;
  const tall = body + (duel && head ? head.height : 0);
  const [a, b] = sides;
  /** The slanted rows stand under one another along the slant. */
  const slantAt = (i: number) => { const f = (i * (row + gap) + row / 2) / body; return shape === 1 ? { left: slantOf(body) * (1 - f), right: slantOf(body) * f } : undefined; };
  const scored = a.score !== null && a.score !== undefined;
  const vars = { '--row': `${row}px`, '--gap': `${gap}px`, '--sl': `${slantOf(body)}px`, '--pt': `${pointOf(body)}px`, '--cut': `${cornerOf(body)}px`, '--top': `${Math.max(2, Math.round((tall - crestOf(row) - font * 2.1 - 4) / 2))}px`, ...style } as React.CSSProperties;
  const inner = (
    <>
      {head && !duel && <span className="mb-head" style={{ height: head.height }}><Head live={live} head={head} /></span>}
      <span className="mb-body" style={{ height: tall }}>
        {sides.map((s, i) => <Side key={i} s={s} i={i} row={row} font={font} heading={heading} duel={duel} slant={slantAt(i)} />)}
        {duel && (
          <span className="mb-mid" style={{ height: crestOf(row) }}>
            {scored ? <span className="mb-duel font-logik-extended-bold" style={{ fontSize: Math.max(15, Math.min(24, row * 0.52)) }}><b data-won={a.won ? '' : undefined}>{a.score}</b><i>:</i><b data-won={b.won ? '' : undefined}>{b.score}</b></span>
              : time ? <span className="mb-time font-logik-extended-bold" style={{ fontSize: Math.max(11.5, Math.min(16, row * 0.32)) }}>{time}</span> : <span className="mb-vs" />}
            {live ? <LiveDot className="w-2 h-2" /> : day ? <span className="mb-day">{day}</span> : null}
          </span>
        )}
        <span aria-hidden className="mb-ring" />
      </span>
    </>
  );
  const props = {
    className: cn('mb', className), style: vars, 'data-box': shape, 'data-duel': duel ? '' : undefined, 'data-live': live ? '' : undefined, 'data-final': final ? '' : undefined,
    'data-away': away ? '' : undefined, 'data-near': near ? '' : undefined, 'data-done': sides.some((s) => s.won) ? '' : undefined, 'data-open': sides.every((s) => !s.team) ? '' : undefined, ...rest,
  };
  return to ? <PlaceLink to={to} {...(props as object)}>{inner}</PlaceLink> : <div {...props}>{inner}</div>;
}

function Head({ live, head }: { live?: boolean; head: { when: string; bo: string } }) {
  return <>{live ? <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--live)' }}><LiveDot className="w-1.5 h-1.5" />{t('common.live')}</span> : <span>{head.when}</span>}<span>{head.bo}</span></>;
}
