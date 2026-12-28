'use client';

// The bracket and the LAN, in the look of the live site's LAN bracket (format-preview/LanBracket): match
// cards of a dark, quiet glass with a team's name in the theme's heading font, columns named over their
// middle, the final lit in the accent. Where the champion will stand, over the final, there is a cup
// in outline; the champion's crest takes its place. A slot whose team is not known yet is an open,
// dashed place that says who will stand there when no line shows it; a free pass is a dashed slot.
// One tree for 4 to 32 teams: it takes the largest cards that stay readable, is zoomed to the page (up
// to 1.8×) and stands in its middle; when the page is too narrow, the rounds stand one under another.

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import type { Place } from '../places';
import { Empty, FitText, LiveDot, TeamCrest, useBox } from '../pieces/basics';
import { filledBracket } from '../fixtures/brackets';
import { bracketShape, bracketToCome, lanSeed, type Shape } from '../season/bracket';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { t } from '../text';
import { viewsOf } from './TablesScreens';
import { Screen, type ScreenProps } from './Screen';
import { roundName, roundOf } from '../season/rounds';
import './tables.css';

export { roundName };

/** A card's measures at zoom 1. Without a head (`head` 0) the date stands where the score will be. */
interface Size { card: number; gap: number; head: number; row: number; space: number; font: number }
const SIZES: readonly Size[] = [
  { card: 272, gap: 84, head: 26, row: 42, space: 24, font: 14 },
  { card: 252, gap: 56, head: 23, row: 35, space: 18, font: 13 },
  { card: 228, gap: 44, head: 20, row: 29, space: 12, font: 12 },
  { card: 190, gap: 30, head: 19, row: 27, space: 9, font: 12 },
  { card: 210, gap: 36, head: 0, row: 27, space: 10, font: 12 },
  { card: 190, gap: 30, head: 0, row: 23, space: 6, font: 11.5 },
];
/** Whether names stand in the theme's heading font: not when it is very wide, or on the narrowest cards. */
const HeadingNames = createContext(true);
function useHeadingFits(): boolean {
  const [fits, setFits] = useState(true);
  useEffect(() => {
    const measure = () => {
      const [a, b] = ['font-logik-extended-bold uppercase', 'font-semibold uppercase'].map((cls) => {
        const el = document.body.querySelector('[data-tournament]')?.appendChild(document.createElement('span'));
        if (!el) return 1;
        el.className = `${cls} fixed invisible whitespace-nowrap`; el.style.fontSize = '20px'; el.textContent = 'Agresywny Pilates';
        const w = el.offsetWidth; el.remove(); return w;
      });
      setFits(a / b < 1.3);
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
  }, []);
  return fits;
}
const cardHeight = (s: Size) => s.head + 2 * s.row + 3;

/** Who will stand in an open slot, when no line of the tree shows it: a loser from above, a place of the LAN qualifier. */
function openSlot(season: Season, m: SeasonMatch, side: 'a' | 'b'): string | null {
  const feeder = side === 'a' ? m.feederA : m.feederB;
  if (feeder?.result === 'loser') { const from = season.world.matchById.get(feeder.matchId); return from ? t('match.loserOfRound', { round: roundOf(from, season) }) : null; }
  return feeder ? null : lanSeed(season, m, side)?.text ?? null;
}

function Side({ m, side, hover, onHover, size, when }: { m: SeasonMatch; side: 'a' | 'b'; hover: string | null; onHover: (id: string | null) => void; size: Size; when?: string }) {
  const season = useSeason();
  const heading = useContext(HeadingNames) && size.card > 200;
  // A team certain of its LAN place stands in its slot before the bracket is drawn.
  const id = m[side] ?? lanSeed(season, m, side)?.teamId ?? null;
  const team = season.team(id) ?? (id ? season.world.teamById.get(id) ?? null : null);
  const score = side === 'a' ? m.scoreA : m.scoreB;
  const won = m.winnerId !== null && m.winnerId === id;
  const lost = m.status === 'done' && !won && m.winnerId !== null;
  const crest = Math.round(size.row * 0.68);
  const open = team ? null : openSlot(season, m, side);
  return (
    <span className="br-side" data-won={won ? '' : undefined} data-lost={lost ? '' : undefined} data-hover={hover && hover === id ? '' : undefined}
      style={{ height: size.row }} onMouseEnter={() => onHover(id)}>
      {team ? <TeamCrest team={team} size={crest} /> : <span aria-hidden className="br-open" style={{ width: crest, height: crest }} />}
      <span className="flex-1 min-w-0">
        {team ? <FitText text={team.name} max={size.font} min={8.5} lines={size.row >= 27 ? 2 : 1} className={heading ? 'font-logik-extended-bold uppercase tracking-tight' : 'font-semibold'} />
          : open ? <FitText text={open} max={Math.min(12.5, size.font)} min={9} lines={2} className="br-muted" />
          : <span className="sr-only">{t('match.teamsUnknown')}</span>}
      </span>
      {score !== null ? <span className="br-score" style={{ fontSize: size.font + 3 }}>{score}</span> : when ? <span className="br-muted shrink-0 text-[10.5px] tabular-nums">{when}</span> : null}
    </span>
  );
}

function Card({ m, hover, onHover, size, final, listed }: { listed?: boolean; m: SeasonMatch; hover: string | null; onHover: (id: string | null) => void; size: Size; final: boolean }) {
  const season = useSeason();
  // In the tree a free pass is an empty slot (its team stands one column on); in a list it needs the name.
  if (m.status === 'bye') {
    const team = listed ? season.team(m.a ?? m.b) : null;
    return <span className={cn('br-bye', team && 'br-bye-team')} style={{ height: size.row + 8 }}>{team && <><TeamCrest team={team} size={28} /><span className="flex-1 min-w-0 font-semibold text-[14px]" style={{ color: 'var(--ink)' }}>{team.name}</span></>}{t('match.bye')}</span>;
  }
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  const known = !!(m.a && m.b);
  const compact = size.head === 0;
  const body = (
    <>
      {!compact && (
        <span className="br-head" style={{ height: size.head }}>
          {live ? <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--live)' }}><LiveDot className="w-1.5 h-1.5" />{t('common.live')}</span>
            : <span>{w ? `${w.weekday} ${w.dateShort}, ${w.time}` : ''}</span>}
          <span>{t('common.bo', { n: m.bestOf })}</span>
        </span>
      )}
      <Side m={m} side="a" hover={hover} onHover={onHover} size={size} when={compact && w ? w.dateShort : undefined} />
      <span aria-hidden className="br-rule" />
      <Side m={m} side="b" hover={hover} onHover={onHover} size={size} when={compact && w ? w.time : undefined} />
    </>
  );
  const cls = cn('br-card', known && 'br-link');
  const state = { 'data-live': live ? '' : undefined, 'data-final': final ? '' : undefined, 'data-open': known || m.a || m.b ? undefined : '', 'data-away': hover && m.a !== hover && m.b !== hover ? '' : undefined };
  return known && season.match(m.id) ? <PlaceLink to={m.place} onMouseLeave={() => onHover(null)} className={cls} {...state}>{body}</PlaceLink>
    : <div onMouseLeave={() => onHover(null)} className={cls} {...state}>{body}</div>;
}

/** The place over the final: a cup in outline until there is a champion, then its crest in the accent's light. */
function Summit({ size, winner }: { size: number; winner: string | null }) {
  const season = useSeason();
  const team = season.team(winner);
  return (
    <span className="br-summit" data-won={team ? '' : undefined} style={{ width: size, height: size }}>
      {team ? <TeamCrest team={team} size={Math.round(size * 0.92)} alt={t('start.champion')} className="relative" />
        : <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 7h18v11c0 6.5-3.6 11-9 11s-9-4.5-9-11V7Z" /><path d="M15 11H8.5c0 6.4 2.7 10.4 7.6 11.3M33 11h6.500c0 6.400-2.700 10.400-7.600 11.300" /><path d="M24 29v6M18.500 41c0-3.600 2.200-6 5.500-6s5.500 2.400 5.500 6M15.500 41h17" />
        </svg>}
    </span>
  );
}

const TITLE = 34;
const BAND = 26;
const BETWEEN = 26;

interface Geometry { size: Size; gap: number; pitch: number; zoom: number; width: number; height: number; scroll: boolean }

/** The largest cards that stay readable at the page's size, their rows and columns spread over the room that is left. */
function fit(shape: Shape, box: { w: number; h: number }): Geometry | null {
  if (box.w < 640) return null;
  const slots = Math.max(1, shape.upper + shape.lower);
  const fixed = TITLE + (shape.bands ? 2 * BAND + TITLE + BETWEEN : 0) + 8;
  const cap = 1.8 * Math.max(1, box.w / 1440);
  const width = (s: Size, gap = s.gap) => shape.cols * s.card + (shape.cols - 1) * gap;
  const tried = SIZES.map((size) => ({ size, z: Math.min(cap, box.w / width(size), box.h / (fixed + slots * (cardHeight(size) + size.space))) }));
  const best = tried.find((x) => x.z * x.size.font >= 12.4) ?? tried.reduce((a, b) => (b.z * b.size.font > a.z * a.size.font ? b : a));
  const scroll = best.z * best.size.font < 10;
  // Too many rounds for the height: the tree keeps a readable size and the page scrolls.
  const size = scroll ? SIZES[box.w / width(SIZES[2]) >= 0.86 ? 2 : 4] : best.size;
  const zoom = scroll ? Math.min(1.1, box.w / width(size)) : best.z;
  if (zoom * size.font < 8.6) return null;
  const ch = cardHeight(size);
  const pitch = scroll ? ch + size.space : Math.min(2.05 * ch, Math.max(ch + size.space, (box.h / zoom - fixed) / slots));
  const gap = shape.cols > 1 ? Math.min(size.gap * 2, Math.max(size.gap, (box.w / zoom - shape.cols * size.card) / (shape.cols - 1))) : 0;
  return { size, gap, pitch, zoom, width: width(size, gap), height: fixed + slots * pitch, scroll };
}

function Tree({ matches, shape, g, boxH }: { matches: SeasonMatch[]; shape: Shape; g: Geometry; boxH: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const { card, row } = g.size;
  const ch = cardHeight(g.size);
  const upperTop = TITLE + (shape.bands ? BAND : 0);
  const lowerTop = upperTop + shape.upper * g.pitch + BETWEEN + BAND + TITLE;
  const x = (col: number) => col * (card + g.gap);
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
  const height = Math.max(g.height, ...[...middle.values()].map((v) => v + ch / 2 + 4));
  const finalMatch = final ? byId.get(final.id) : undefined;
  const room = final ? middle.get(final.id)! - ch / 2 - TITLE - 14 : 0;
  const summit = Math.min(96, room - 10);
  const top = g.scroll ? 0 : Math.max(0, (boxH / g.zoom - height) / 2);
  const isFinal = (h: Shape['headings'][number]) => h.text === t('standings.theFinal') || h.text === t('standings.grandFinal');
  return (
    <div className="relative mx-auto" style={{ width: g.width, height, top, zoom: g.zoom }}>
      {final && <span aria-hidden className="br-glow" data-won={finalMatch?.winnerId ? '' : undefined} style={{ left: x(final.col) + card / 2, top: middle.get(final.id)! - (summit > 40 ? summit / 2 : 0) }} />}
      <svg className="absolute inset-0 pointer-events-none overflow-visible" width={g.width} height={height} aria-hidden>
        {shape.links.map(({ from, to }) => {
          const a = shape.placed.find((p) => p.id === from)!;
          const b = shape.placed.find((p) => p.id === to)!;
          const m = byId.get(from);
          if (!m) return null;
          const x2 = x(b.col);
          const y1 = middle.get(from)!;
          const xm = x2 - Math.min(g.gap, g.size.gap) / 2;
          const own = hover !== null && m.winnerId === hover;
          return <path key={from} className="br-line" data-done={m.status === 'done' ? '' : undefined} data-bye={m.status === 'bye' ? '' : undefined} data-own={own ? '' : undefined} data-away={hover && !own ? '' : undefined}
            d={`M ${x(a.col) + card} ${y1} H ${xm} V ${middle.get(to)!} H ${x2}`} />;
        })}
      </svg>
      {shape.bands && (['upper', 'lower'] as const).map((band) => (
        <div key={band} className="absolute left-0 font-logik-extended-bold uppercase text-[13px] tracking-[0.14em] whitespace-nowrap" style={{ top: (band === 'upper' ? upperTop : lowerTop) - TITLE - BAND, color: 'var(--ink-heading)' }}>{t(`standings.${band}`)}</div>
      ))}
      {shape.headings.map((h) => (
        <div key={`${h.band} ${h.col} ${h.text}`} className="absolute" style={{ left: x(h.col), width: card, top: (h.band === 'upper' ? upperTop : lowerTop) - TITLE + 5 }}>
          <FitText text={h.text} max={13} min={9} className="font-logik uppercase tracking-[0.14em] text-center whitespace-nowrap" style={{ color: isFinal(h) ? 'var(--mark)' : 'var(--ink-muted)', fontWeight: 600 }} />
        </div>
      ))}
      {final && summit >= 40 && <div className="absolute grid place-items-center" style={{ left: x(final.col), width: card, top: middle.get(final.id)! - ch / 2 - summit - 14 }}><Summit size={summit} winner={finalMatch?.winnerId ?? null} /></div>}
      {shape.placed.map((p) => {
        const m = byId.get(p.id)!;
        const h = m.status === 'bye' ? row + 8 : ch;
        return (
          <div key={p.id} className="absolute" style={{ left: x(p.col), top: middle.get(p.id)! - h / 2, width: card }}>
            {p.section === 'third' && <div className="br-muted absolute -top-6 inset-x-0 text-center text-[12px] font-semibold uppercase tracking-[0.1em]">{t('standings.third')}</div>}
            <Card m={m} hover={hover} onHover={setHover} size={g.size} final={p.section === 'final'} />
          </div>
        );
      })}
    </div>
  );
}

/** One round under another, for a page too narrow for the tree (a phone). */
function Rounds({ matches, shape }: { matches: SeasonMatch[]; shape: Shape }) {
  const byId = new Map(matches.map((m) => [m.id, m]));
  const groups = new Map<string, { title: string; list: SeasonMatch[]; final: boolean }>();
  const sorted = [...shape.placed].sort((a, b) => a.col - b.col || (a.section === 'lower' ? 1 : 0) - (b.section === 'lower' ? 1 : 0) || a.y - b.y);
  for (const p of sorted) {
    const m = byId.get(p.id);
    if (!m) continue;
    const band = p.section === 'lower' || p.section === 'wildcard' ? 'lower' : 'upper';
    const heading = p.section === 'third' ? t('standings.third') : shape.headings.find((h) => h.col === p.col && (p.section === 'final' || h.band === band))?.text ?? '';
    const title = shape.bands && (p.section === 'upper' || p.section === 'lower') ? `${t(`standings.${band}`)} · ${heading}` : heading;
    const g = groups.get(title) ?? { title, list: [], final: p.section === 'final' };
    g.list.push(m);
    groups.set(title, g);
  }
  return (
    <div className="space-y-8 pt-2 pb-6">
      {[...groups.values()].map((g) => (
        <section key={g.title}>
          <h2 className="mb-3 text-center font-logik text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ color: g.final ? 'var(--mark)' : 'var(--ink-muted)' }}>{g.title}</h2>
          {g.final && <div className="relative grid place-items-center mb-4"><span aria-hidden className="br-glow" data-won={g.list[0]?.winnerId ? '' : undefined} style={{ left: 0, top: '100%', width: '100%', marginLeft: 0 }} /><Summit size={84} winner={g.list[0]?.winnerId ?? null} /></div>}
          <div className={cn('grid gap-3 grid-cols-1', g.list.length > 1 && 'min-[600px]:grid-cols-2')}>
            {g.list.map((m) => <Card key={m.id} m={m} hover={null} onHover={() => {}} size={SIZES[0]} final={g.final} listed />)}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Bracket({ matches }: { matches: SeasonMatch[] }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const shape = useMemo(() => bracketShape(matches), [matches]);
  const g = box.w > 0 ? fit(shape, box) : null;
  const heading = useHeadingFits();
  // Before the draw the frame lets the page flow, so the tree takes the window's height itself.
  return (
    <HeadingNames.Provider value={heading}>
    <div ref={ref} className={cn('h-full min-h-[320px]', box.w > 0 && (!g || g.scroll) ? 'overflow-y-auto overflow-x-hidden nav-scroll' : 'br-clip')}
      style={season.drawn ? undefined : { height: 'calc(100dvh - var(--v9-top, 0px) - var(--v9-band, 0px) - var(--v9-bottom, 0px) - 30px)' }}>
      {box.w > 0 && (g ? <Tree matches={matches} shape={shape} g={g} boxH={box.h} /> : <Rounds matches={matches} shape={shape} />)}
    </div>
    </HeadingNames.Provider>
  );
}

function BracketView({ place, heading, ...props }: ScreenProps & { place: Place; heading: string; views?: React.ReactNode }) {
  const season = useSeason();
  const fill = useNav().query('fill');
  const matches = useMemo(() => (fill ? filledBracket(season, fill) : null) ?? (season.bracket.length ? season.bracket : bracketToCome(season)), [season, fill]);
  return (
    <Screen {...props} heading={heading} under={viewsOf(props.views, place)} scroll={false} className="!px-3 !pb-3 pt-3">
      {matches.length ? <Bracket matches={matches} /> : <Empty>{t('bracket.empty')}</Empty>}
    </Screen>
  );
}
export const BracketScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'bracket' }} heading={t('places.bracket')} />;
export const LanScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'lan' }} heading={t('places.lan')} />;
