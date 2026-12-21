'use client';

// The bracket and the LAN (WP-83), left to right in time: plain Polish names over the columns
// ("Półfinały", "Finał"; a double bracket's upper and lower halves), no match codes, and a slot whose
// team is not known yet drawn as a quiet dash; the line from a match shows where its winner goes, lit
// in the accent once the winner is known. The tree is drawn for its own size and zoomed to fill the
// page, up to 1.8×; when the page is too narrow even for small cards, the rounds stand one under another.

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { Place } from '../places';
import { Empty, FitText, LiveDot, TeamCrest, useBox } from '../pieces/basics';
import { bracketShape, type Shape } from '../season/bracket';
import type { SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { t } from '../text';
import { viewsOf } from './TablesScreens';
import { Screen, type ScreenProps } from './Screen';
import { roundName } from '../season/rounds';
import './tables.css';

export { roundName };

function Side({ m, side, hover, onHover, row }: { m: SeasonMatch; side: 'a' | 'b'; hover: string | null; onHover: (id: string | null) => void; row: number }) {
  const season = useSeason();
  const team = season.team(m[side]);
  const score = side === 'a' ? m.scoreA : m.scoreB;
  const won = m.winnerId !== null && m.winnerId === m[side];
  const lost = m.status === 'done' && !won && m.winnerId !== null;
  const crest = Math.round(row * 0.68);
  return (
    <span className="flex items-center gap-2 px-2 min-w-0" style={{ height: row, opacity: lost ? 0.45 : 1, background: hover && hover === m[side] ? 'var(--accent-wash)' : won ? 'linear-gradient(to right, color-mix(in srgb, var(--accent) 16%, transparent), transparent)' : undefined }}
      onMouseEnter={() => onHover(m[side])}>
      {team ? <TeamCrest team={team} size={crest} /> : <span aria-hidden className="shrink-0 rounded-sm" style={{ width: crest, height: crest, background: 'var(--wash)' }} />}
      <span className="flex-1 min-w-0">
        {team ? <FitText text={team.name} max={14} min={10} lines={2} className="font-semibold leading-tight" style={{ color: won ? 'var(--mark)' : 'var(--ink)' }} />
          : <span aria-label={t('match.teamsUnknown')} style={{ color: 'var(--ink-muted)' }}>–</span>}
      </span>
      {score !== null && <span className="font-logik-extended-bold tabular-nums text-[15px]" style={{ color: won ? 'var(--mark)' : 'var(--ink-muted)' }}>{score}</span>}
    </span>
  );
}

const HEAD = 20;

function Card({ m, hover, onHover, row }: { m: SeasonMatch; hover: string | null; onHover: (id: string | null) => void; row: number }) {
  const season = useSeason();
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  return (
    <PlaceLink to={m.place} onMouseLeave={() => onHover(null)} className="block w-full rounded-lg overflow-hidden transition-colors hover:bg-[var(--wash)] focus-visible:ring-2 ring-[var(--accent)] outline-none"
      style={{ border: `1px solid ${live ? 'var(--live)' : 'var(--line)'}`, background: 'color-mix(in srgb, var(--ink) 4%, transparent)' }}>
      <span className="flex items-center gap-1.5 px-2 text-[11px] tabular-nums" style={{ height: HEAD, color: live ? 'var(--live)' : 'var(--ink-muted)' }}>
        {live && <LiveDot className="w-1.5 h-1.5" />}
        <span className="truncate">{live ? t('common.live') : w ? `${w.weekday} ${w.dateShort}, ${w.time}` : ''}</span>
      </span>
      <Side m={m} side="a" hover={hover} onHover={onHover} row={row} />
      <span className="block h-px" style={{ background: 'var(--line)' }} />
      <Side m={m} side="b" hover={hover} onHover={onHover} row={row} />
    </PlaceLink>
  );
}

/** The tree's measures at zoom 1. */
const CARD = 250;
const GAP = 56;
const ROW = 32;
const SPACE = 22;
const TITLE = 28;
const BAND = 26;
const BETWEEN = 26;

interface Geometry { card: number; gap: number; row: number; pitch: number; zoom: number; width: number; height: number; scroll: boolean }

/**
 * Fits the tree to the box: a larger box zooms it (up to 2.6× a 1440 px page, so a LAN of four fills it) and
 * spreads its rows over the height; a smaller one narrows its cards and rows.
 */
function fit(shape: Shape, box: { w: number; h: number }): Geometry | null {
  const slots = Math.max(1, shape.upper + shape.lower);
  const fixed = TITLE + (shape.bands ? 2 * BAND + TITLE + BETWEEN : 0);
  const ch = (row: number) => HEAD + 2 * row + 1;
  const needW = shape.cols * CARD + (shape.cols - 1) * GAP;
  const needH = fixed + slots * (ch(ROW) + SPACE);
  const z = Math.min(box.w / needW, box.h / needH);
  if (z >= 1) {
    const zoom = Math.min(z, 2.6 * Math.max(1, box.w / 1440));
    const pitch = Math.min(3 * ch(ROW), Math.max(ch(ROW) + SPACE, (box.h / zoom - fixed - 8) / slots));
    return { card: CARD, gap: GAP, row: ROW, pitch, zoom, width: needW, height: fixed + slots * pitch, scroll: false };
  }
  const gap = shape.cols > 6 ? 28 : 36;
  const card = Math.min(CARD, Math.floor((box.w - 8 - (shape.cols - 1) * gap) / shape.cols));
  if (card < 132) return null;
  const row = 28;
  const pitch = Math.max(ch(row) + 10, Math.min(ch(ROW) + SPACE, (box.h - fixed) / Math.max(1, slots)));
  const height = fixed + slots * pitch;
  return { card, gap, row: pitch >= ch(ROW) + 10 ? ROW : row, pitch, zoom: 1, width: shape.cols * card + (shape.cols - 1) * gap, height, scroll: height > box.h };
}

function Tree({ matches, shape, g }: { matches: SeasonMatch[]; shape: Shape; g: Geometry }) {
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const ch = HEAD + 2 * g.row + 1;
  const upperTop = TITLE + (shape.bands ? BAND : 0);
  const lowerTop = upperTop + shape.upper * g.pitch + BETWEEN + BAND + TITLE;
  const x = (col: number) => col * (g.card + g.gap);
  // The middle of each card: its slot, a final level between what feeds it, the third place under the final.
  const middle = new Map<string, number>();
  for (const p of shape.placed) {
    if (p.section === 'final' || p.section === 'third') continue;
    middle.set(p.id, p.y < shape.upper ? upperTop + p.y * g.pitch : lowerTop + (p.y - shape.upper) * g.pitch);
  }
  for (const p of shape.placed.filter((q) => q.section === 'final')) {
    const from = shape.links.filter((l) => l.to === p.id).map((l) => middle.get(l.from)).filter((v): v is number => v !== undefined);
    middle.set(p.id, from.length ? from.reduce((a, b) => a + b, 0) / from.length : upperTop + g.pitch / 2);
  }
  const final = shape.placed.find((q) => q.section === 'final');
  for (const p of shape.placed.filter((q) => q.section === 'third')) middle.set(p.id, (final ? middle.get(final.id)! : upperTop) + ch + 56);
  const shown = shape.placed.filter((p) => byId.get(p.id)?.status !== 'bye');
  const height = Math.max(g.height, ...[...middle.values()].map((v) => v + ch / 2 + 4));
  return (
    <div className="relative mx-auto" style={{ width: g.width, height, zoom: g.zoom }}>
      <svg className="absolute inset-0 pointer-events-none" width={g.width} height={height} aria-hidden>
        {shape.links.map(({ from, to }) => {
          const a = shape.placed.find((p) => p.id === from)!;
          const b = shape.placed.find((p) => p.id === to)!;
          const m = byId.get(from);
          if (!m || m.status === 'bye') return null;
          const x1 = x(a.col) + g.card;
          const x2 = x(b.col);
          const y1 = middle.get(from)!;
          const y2 = middle.get(to)!;
          const xm = x2 - g.gap / 2;
          const done = m.status === 'done';
          return <path key={from} d={`M ${x1} ${y1} H ${xm} V ${y2} H ${x2}`} fill="none" stroke={done ? 'color-mix(in srgb, var(--accent) 75%, transparent)' : 'var(--line-strong)'} strokeWidth={done ? 2 : 1.5} />;
        })}
      </svg>
      {shape.bands && (['upper', 'lower'] as const).map((band) => (
        <div key={band} className="absolute left-0 font-logik-extended-bold uppercase text-[13px] tracking-[0.16em]" style={{ top: (band === 'upper' ? upperTop : lowerTop) - TITLE - BAND, color: 'var(--ink-heading)' }}>{t(`standings.${band}`)}</div>
      ))}
      {shape.headings.map((h) => (
        <div key={`${h.band} ${h.col} ${h.text}`} className="absolute truncate text-[12px] font-semibold uppercase tracking-[0.1em]"
          style={{ left: x(h.col), width: g.card, top: (h.band === 'upper' ? upperTop : lowerTop) - TITLE + 4, color: h.text === t('standings.theFinal') || h.text === t('standings.grandFinal') ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{h.text}</div>
      ))}
      {shown.map((p) => {
        const m = byId.get(p.id)!;
        const top = middle.get(p.id)! - ch / 2;
        return (
          <div key={p.id} className="absolute" style={{ left: x(p.col), top, width: g.card }}>
            {p.section === 'third' && <div className="absolute -top-6 left-0 text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--ink-muted)' }}>{t('standings.third')}</div>}
            <Card m={m} hover={hover} onHover={setHover} row={g.row} />
          </div>
        );
      })}
    </div>
  );
}

/** One round under another, for a page too narrow for the tree (a phone). */
function Rounds({ matches, shape }: { matches: SeasonMatch[]; shape: Shape }) {
  const [hover, setHover] = useState<string | null>(null);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const groups = new Map<string, { title: string; list: SeasonMatch[] }>();
  const sorted = [...shape.placed].sort((a, b) => a.col - b.col || (a.section === 'lower' ? 1 : 0) - (b.section === 'lower' ? 1 : 0) || a.y - b.y);
  for (const p of sorted) {
    const m = byId.get(p.id);
    if (!m || m.status === 'bye') continue;
    const band = p.section === 'lower' || p.section === 'wildcard' ? 'lower' : 'upper';
    const heading = p.section === 'third' ? t('standings.third') : shape.headings.find((h) => h.col === p.col && (p.section === 'final' || h.band === band))?.text ?? '';
    const title = shape.bands && (p.section === 'upper' || p.section === 'lower') ? `${t(`standings.${band}`)} · ${heading}` : heading;
    const g = groups.get(title) ?? { title, list: [] };
    g.list.push(m);
    groups.set(title, g);
  }
  return (
    <div className="space-y-7 pb-4">
      {[...groups.values()].map((g) => (
        <section key={g.title}>
          <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--ink-heading)' }}>{g.title}</h2>
          <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2">{g.list.map((m) => <Card key={m.id} m={m} hover={hover} onHover={setHover} row={34} />)}</div>
        </section>
      ))}
    </div>
  );
}

export function Bracket({ matches }: { matches: SeasonMatch[] }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const shape = useMemo(() => bracketShape(matches), [matches]);
  const g = box.w > 0 ? fit(shape, box) : null;
  return (
    <div ref={ref} className={cn('h-full min-h-[320px]', (!g || g.scroll) && 'overflow-y-auto nav-scroll')}>
      {box.w > 0 && (g ? <Tree matches={matches} shape={shape} g={g} /> : <div className="px-1"><Rounds matches={matches} shape={shape} /></div>)}
    </div>
  );
}

function BracketView({ place, heading, ...props }: ScreenProps & { place: Place; heading: string; views?: React.ReactNode }) {
  const season = useSeason();
  const mine = useMyTeam();
  return (
    <Screen {...props} heading={heading} under={viewsOf(props.views, place)} scroll={false} className="!px-3 !pb-3 pt-3">
      {season.bracket.length ? <Bracket key={mine?.id ?? ''} matches={season.bracket} /> : <Empty>{t('bracket.empty')}</Empty>}
    </Screen>
  );
}
export const BracketScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'bracket' }} heading={t('places.bracket')} />;
export const LanScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'lan' }} heading={t('places.lan')} />;
