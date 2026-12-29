'use client';

// The bracket and the LAN, in the look of the live site's LAN bracket (format-preview/LanBracket): match
// boxes with cut corners (pieces/MatchBox.tsx), columns named over their middle, the
// final lit in the accent. Where the champion will stand, over the final, there is a cup
// in outline; the champion's crest takes its place. A place whose team is not known yet shows where the
// team will come from as the crests of who can still come (the owner's choice of three). A free pass is a dashed slot.
// One tree for 4 to 32 teams: it takes the largest cards that stay readable, is zoomed to the page (up
// to 1.8×) and stands in its middle; when the page is too narrow, the rounds stand one under another.

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import type { Place } from '../places';
import { Empty, FitText, TeamCrest, useBox } from '../pieces/basics';
import { BoxShape, CUT, DUEL, edgeOf, MatchBox, rowMiddle, type BoxSide } from '../pieces/MatchBox';
import { filledBracket } from '../fixtures/brackets';
import { bracketShape, bracketToCome, lanSeed, type Shape } from '../season/bracket';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { t } from '../text';
import { viewsOf } from './TablesScreens';
import { Screen, type ScreenProps } from './Screen';
import { fromRound, roundName } from '../season/rounds';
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

// -- Where a team comes from -----------------------------------------------------------------------

// The owner's choice is the crests (2026-12-30); the two others stay here until the round ends.
const CRESTS: number = 1;
const LINES = 2;
const LABELS = 3;

interface Paths {
  way: number;
  /** The tree draws the lines; a list of rounds cannot. */
  tree: boolean;
  byId: ReadonlyMap<string, SeasonMatch>;
  /** Short labels of the matches ("G2", "D1"). */
  labels: ReadonlyMap<string, string>;
  /** The match under the pointer and the matches its teams come from and go to. */
  near: ReadonlySet<string> | null;
}
const PathContext = createContext<Paths>({ way: CRESTS, tree: true, byId: new Map(), labels: new Map(), near: null });

const feederOf = (m: SeasonMatch, side: 'a' | 'b') => (side === 'a' ? m.feederA : m.feederB);
/** Whether a place still waits for the team of an earlier match. */
const waits = (m: SeasonMatch, side: 'a' | 'b') => m.status !== 'bye' && !m[side] && !!feederOf(m, side);

/** "G1" and on in the upper bracket, "D1" in the lower, "DK1" for the wild card, round by round. */
function labelsOf(matches: readonly SeasonMatch[]): Map<string, string> {
  const out = new Map<string, string>();
  const count: Record<string, number> = {};
  const double = matches.some((m) => m.side === 'lower');
  for (const m of [...matches].filter((x) => x.status !== 'bye').sort((a, b) => a.round - b.round || a.position - b.position)) {
    const kind = m.side === 'lower' ? 'D' : m.side === 'wildcard' ? 'DK' : m.nextWinner ? (double ? 'G' : 'M') : null;
    if (kind) out.set(m.id, `${kind}${(count[kind] = (count[kind] ?? 0) + 1)}`);
  }
  return out;
}

/** Everyone who can still come to a place: the teams of the match before it, or of the matches before that one; null while one of them is open. */
function candidates(byId: Paths['byId'], m: SeasonMatch, side: 'a' | 'b'): string[] | null {
  const f = feederOf(m, side);
  const from = f && byId.get(f.matchId);
  if (!from) return null;
  if (from.winnerId && from.a && from.b) return [f.result === 'winner' ? from.winnerId : from.winnerId === from.a ? from.b : from.a];
  const both = (['a', 'b'] as const).map((s) => (from[s] ? [from[s]!] : candidates(byId, from, s)));
  return both[0] && both[1] ? [...new Set([...both[0], ...both[1]])] : null;
}

const Down = ({ size }: { size: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75}><path d="M8 2v11M3.500 8.500 8 13l4.500-4.500" /></svg>
);

/** What an open place says: nothing when the tree's line already shows it. */
function useOpen(m: SeasonMatch, side: 'a' | 'b', size: Size): Pick<BoxSide, 'open' | 'mark'> {
  const season = useSeason();
  const p = useContext(PathContext);
  const f = feederOf(m, side);
  if (!f) { const text = lanSeed(season, m, side)?.text; return text ? { open: <FitText text={text} max={Math.min(12.5, size.font)} min={9} lines={2} className="br-muted" /> } : {}; }
  const from = p.byId.get(f.matchId);
  if (!from || !waits(m, side)) return {};
  const down = f.result === 'loser';
  if (p.way === CRESTS) {
    const list = candidates(p.byId, m, side);
    const mark = down ? <Down size={Math.round(size.row * 0.42)} /> : undefined;
    const crest = Math.round(Math.min(size.row * 0.72, 30));
    if (list && list.length <= 4) return { mark, open: <span className="mb-cands">{list.map((id, i) => <React.Fragment key={id}>{i > 0 && <i>/</i>}<TeamCrest team={season.team(id) ?? season.world.teamById.get(id)} size={crest} alt={season.team(id)?.name} /></React.Fragment>)}</span> };
    return { mark, open: down ? <span className="mb-from">{fromRound(from, season)}</span> : undefined };
  }
  if (p.way === LINES && p.tree) return {};
  if (p.way === LINES) return { mark: down ? <Down size={Math.round(size.row * 0.42)} /> : undefined, open: <span className="mb-from">{fromRound(from, season)}</span> };
  const label = p.labels.get(from.id);
  return label && (down || !p.tree) ? { open: <span className="mb-from">{t(down ? 'bracket.loser' : 'bracket.winner')} <b>{label}</b></span> } : {};
}

function useSide(m: SeasonMatch, side: 'a' | 'b', size: Size, hover: string | null, onHover: (id: string | null) => void): BoxSide {
  const season = useSeason();
  // A team certain of its LAN place stands in its slot before the bracket is drawn.
  const id = m[side] ?? lanSeed(season, m, side)?.teamId ?? null;
  const team = season.team(id) ?? (id ? season.world.teamById.get(id) ?? null : null);
  const open = useOpen(m, side, size);
  const won = m.winnerId !== null && m.winnerId === id;
  return {
    id, team, won, lost: m.status === 'done' && !won && m.winnerId !== null, score: side === 'a' ? m.scoreA : m.scoreB, lit: !!hover && hover === id,
    onEnter: () => onHover(id), ...(team ? {} : open),
  };
}

function Card({ m, hover, onHover, onAt, size, final, listed }: { listed?: boolean; m: SeasonMatch; hover: string | null; onHover: (id: string | null) => void; onAt?: (id: string | null) => void; size: Size; final: boolean }) {
  const season = useSeason();
  const heading = useContext(HeadingNames) && size.card > 200;
  const { labels, way, near, byId } = useContext(PathContext);
  const a = useSide(m, 'a', size, hover, onHover);
  const b = useSide(m, 'b', size, hover, onHover);
  // In the tree a free pass is an empty slot (its team stands one column on); in a list it needs the name.
  if (m.status === 'bye') {
    const team = listed ? season.team(m.a ?? m.b) : null;
    return <span className={cn('br-bye', team && 'br-bye-team')} style={{ height: size.row + 8 }}>{team && <><TeamCrest team={team} size={28} /><span className="flex-1 min-w-0 font-semibold text-[14px]" style={{ color: 'var(--ink)' }}>{team.name}</span></>}{t('match.bye')}</span>;
  }
  const w = m.at === null ? null : words(m.at, season.zone);
  // Until the captains agree on a time: the round's deadline.
  const until = !w && m.deadline ? t('schedule.until', { date: words(m.deadline, season.zone).dateShort }) : '';
  // Hovering a team: the match it can still come to.
  const next = !!hover && m.a !== hover && m.b !== hover && (['a', 'b'] as const).some((s) => waits(m, s) && !!byId.get(feederOf(m, s)!.matchId) && candidates(byId, m, s)?.includes(hover) && (byId.get(feederOf(m, s)!.matchId)!.a === hover || byId.get(feederOf(m, s)!.matchId)!.b === hover));
  const known = !!(m.a && m.b);
  const compact = size.head === 0;
  const label = listed && way === LABELS ? labels.get(m.id) : undefined;
  const bo = t('common.bo', { n: m.bestOf });
  return (
    <MatchBox sides={[{ ...a, when: compact ? w?.dateShort ?? (until || undefined) : undefined }, { ...b, when: compact && w ? w.time : undefined }]} row={size.row} font={size.font} heading={heading}
      head={compact ? null : { height: size.head, when: w ? `${w.weekday} ${w.dateShort}, ${w.time}` : until, bo: label ? `${label} · ${bo}` : bo }} day={w ? `${w.weekday} ${w.dateShort}` : undefined} time={w?.time}
      live={m.status === 'live'} final={final} away={hover ? m.a !== hover && m.b !== hover && !next : !!near && !near.has(m.id)} near={next || (!hover && !!near?.has(m.id))}
      to={known && season.match(m.id) ? m.place : null} onMouseEnter={() => onAt?.(m.id)} onMouseLeave={() => { onHover(null); onAt?.(null); }} />
  );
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
  const cap = 1.8 * Math.max(1, Math.min(1.35, box.w / 1440));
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
  const gap = shape.cols > 1 ? Math.min(size.gap * 2.6, Math.max(size.gap, (box.w / zoom - shape.cols * size.card) / (shape.cols - 1))) : 0;
  return { size, gap, pitch, zoom, width: width(size, gap), height: fixed + slots * pitch, scroll };
}

function Tree({ matches, shape, g, boxH }: { matches: SeasonMatch[]; shape: Shape; g: Geometry; boxH: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const paths = useContext(PathContext);
  const box = useContext(BoxShape);
  const { byId } = paths;
  const { card, row } = g.size;
  const ch = cardHeight(g.size);
  const upperTop = TITLE + (shape.bands ? BAND : 0);
  const lowerTop = upperTop + shape.upper * g.pitch + BETWEEN + BAND + TITLE;
  const x = (col: number) => col * (card + g.gap);
  // The middle of each card: its slot, a final level between what feeds it, the third place under the final.
  const middle = new Map<string, number>();
  // The lines meet the box, not its head: this far under the middle of the whole card.
  const down = box === DUEL ? 0 : g.size.head / 2;
  const body = 2 * row + 3;
  const edge = edgeOf(box, body, 0.5);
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
  const drops = useDrops(matches, shape);
  const wanted = useMemo(() => new Set(drops.map((d) => d.from)), [drops]);
  // A match with a place to fill, or one somebody waits for, lights the matches before and after it.
  const near = useMemo(() => {
    const m = at ? byId.get(at) : undefined;
    if (!m || (hover && !wanted.has(m.id)) || !(wanted.has(m.id) || waits(m, 'a') || waits(m, 'b'))) return null;
    return new Set([m.id, m.nextWinner?.matchId, m.nextLoser?.matchId, waits(m, 'a') ? m.feederA?.matchId : null, waits(m, 'b') ? m.feederB?.matchId : null].filter((v): v is string => !!v));
  }, [at, byId, hover, wanted]);
  const ways = useMemo(() => ({ ...paths, near: hover ? null : near }), [paths, near, hover]);
  const joins = (from: string, to: string) => !!near && (from === at || to === at);
  const isFinal = (h: Shape['headings'][number]) => h.text === t('standings.theFinal') || h.text === t('standings.grandFinal');
  return (
    <PathContext.Provider value={ways}>
    <div className="relative mx-auto" style={{ width: g.width, height, top, zoom: g.zoom }}>
      {final && <span aria-hidden className="br-glow" data-won={finalMatch?.winnerId ? '' : undefined} style={{ left: x(final.col) + card / 2, top: middle.get(final.id)! - (summit > 40 ? summit / 2 : 0) }} />}
      <svg className="absolute inset-0 pointer-events-none overflow-visible" width={g.width} height={height} aria-hidden>
        {shape.links.map(({ from, to }) => {
          const a = shape.placed.find((p) => p.id === from)!;
          const b = shape.placed.find((p) => p.id === to)!;
          const m = byId.get(from);
          if (!m) return null;
          const x2 = x(b.col) + edge.left;
          const bye = m.status === 'bye';
          const y1 = middle.get(from)! + (bye ? 0 : down);
          const xm = x(b.col) - Math.min(g.gap, g.size.gap) / 2;
          const own = hover !== null ? m.winnerId === hover : joins(from, to);
          return <path key={from} className="br-line" data-done={m.status === 'done' ? '' : undefined} data-bye={bye ? '' : undefined} data-own={own ? '' : undefined} data-away={(hover || near) && !own ? '' : undefined}
            d={`M ${x(a.col) + card - (bye ? 0 : edge.right)} ${y1} H ${xm} V ${middle.get(to)! + down} H ${x2}`} />;
        })}
        {paths.way === LINES && drops.map((d) => {
          const lit = joins(d.from, d.to);
          const from = middle.get(d.from)! + down - body / 2;
          const to = middle.get(d.to)! + down - body / 2;
          const y1 = from + (box === DUEL ? body * 0.8 : rowMiddle(box, row, 1));
          const y2 = to + rowMiddle(box, row, d.slot === 'a' ? 0 : 1);
          const out = d.right ? x(d.a) + card - edgeOf(box, body, (y1 - from) / body).right : x(d.a) + edgeOf(box, body, (y1 - from) / body).left;
          const inn = d.left ? x(d.b) + edgeOf(box, body, (y2 - to) / body).left : x(d.b) + card - edgeOf(box, body, (y2 - to) / body).right;
          const room = Math.min(g.gap, g.size.gap) - 8;
          const xm = d.right ? x(d.a) + card + 5 + (d.of - d.i - 1) * Math.min(6, room / d.of) : x(d.a) - 9 - (d.of - d.i - 1) * Math.min(6, room / d.of);
          const c = 5;
          const s1 = Math.sign(xm - out);
          const s2 = Math.sign(inn - xm);
          return (
            <g key={`${d.from} ${d.slot}`}>
              <path className="br-drop" data-lit={lit ? '' : undefined} data-away={(hover || near) && !lit ? '' : undefined} d={`M ${out} ${y1} H ${xm - s1 * c} L ${xm} ${y1 + c} V ${y2 - c} L ${xm + s2 * c} ${y2} H ${inn}`} />
              <circle className="br-drop-end" data-lit={lit ? '' : undefined} data-away={(hover || near) && !lit ? '' : undefined} cx={inn - s2 * 4} cy={y2} r={2.8} />
            </g>
          );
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
            <Card m={m} hover={hover} onHover={setHover} onAt={setAt} size={g.size} final={p.section === 'final'} />
            {paths.way === LABELS && wanted.has(p.id) && <span className="br-label" data-lit={near?.has(p.id) && at !== p.id ? '' : undefined} data-away={near && !near.has(p.id) ? '' : undefined} style={{ left: card + 6, top: h / 2 + down - 15 }}>{paths.labels.get(p.id)}</span>}
          </div>
        );
      })}
    </div>
    </PathContext.Provider>
  );
}

/** The upper bracket's matches whose loser a lower place waits for, and by which gap between the columns its line falls. */
interface Drop { from: string; to: string; slot: 'a' | 'b'; a: number; b: number; right: boolean; left: boolean; i: number; of: number }
function useDrops(matches: SeasonMatch[], shape: Shape): Drop[] {
  return useMemo(() => {
    const at = new Map(shape.placed.map((p) => [p.id, p]));
    const all = matches.flatMap((m) => (['a', 'b'] as const).flatMap((slot) => {
      const f = feederOf(m, slot);
      const from = f?.result === 'loser' && waits(m, slot) ? at.get(f.matchId) : undefined;
      return from ? [{ from: from.id, to: m.id, slot, a: from.col, b: at.get(m.id)!.col, y: from.y }] : [];
    })).sort((p, q) => p.y - q.y);
    return all.map((d) => {
      const same = all.filter((x) => x.a === d.a);
      // Out on the right and in on the left of the next column, or in on the right of the same one; back a column the other way.
      return { ...d, right: d.b >= d.a, left: d.b > d.a, i: same.indexOf(d), of: same.length };
    });
  }, [matches, shape]);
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
    <div className="space-y-8 px-2.5 pt-2 pb-6">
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
  return <Drawn matches={matches} way={CRESTS} />;
}

function Drawn({ matches, way }: { matches: SeasonMatch[]; way: number }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const shape = useMemo(() => bracketShape(matches), [matches]);
  const g = box.w > 0 ? fit(shape, box) : null;
  const heading = useHeadingFits();
  const tree = !!g;
  const paths = useMemo<Paths>(() => ({ way, tree, byId: new Map(matches.map((m) => [m.id, m])), labels: labelsOf(matches), near: null }), [way, tree, matches]);
  // Before the draw the frame lets the page flow, so the tree takes the window's height itself.
  return (
    <HeadingNames.Provider value={heading}><BoxShape.Provider value={CUT}><PathContext.Provider value={paths}>
    <div ref={ref} className={cn('h-full min-h-[320px]', box.w > 0 && (!g || g.scroll) ? 'overflow-y-auto overflow-x-hidden nav-scroll' : 'br-clip')}
      style={season.drawn ? undefined : { height: 'calc(100dvh - var(--v9-top, 0px) - var(--v9-band, 0px) - var(--v9-bottom, 0px) - 30px)' }}>
      {box.w > 0 && (g ? <Tree matches={matches} shape={shape} g={g} boxH={box.h} /> : <Rounds matches={matches} shape={shape} />)}
    </div>
    </PathContext.Provider></BoxShape.Provider></HeadingNames.Provider>
  );
}

function BracketView({ place, heading, ...props }: ScreenProps & { place: Place; heading: string; views?: React.ReactNode }) {
  const season = useSeason();
  const fill = useNav().query('fill');
  const matches = useMemo(() => (fill ? filledBracket(season, fill) : null) ?? (season.bracket.length ? season.bracket : bracketToCome(season)), [season, fill]);
  return (
    <Screen {...props} heading={heading} under={viewsOf(props.views, place)} scroll={false} gutter={false} className="!pb-3 pt-3">
      {matches.length ? <Bracket matches={matches} /> : <Empty>{t('bracket.empty')}</Empty>}
    </Screen>
  );
}
export const BracketScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'bracket' }} heading={t('places.bracket')} />;
export const LanScreen = (props: ScreenProps & { views?: React.ReactNode }) => <BracketView {...props} place={{ kind: 'lan' }} heading={t('places.lan')} />;
