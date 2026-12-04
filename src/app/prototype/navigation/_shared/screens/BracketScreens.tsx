'use client';

// The bracket (and the LAN, a bracket of four): both halves on one canvas while a card stays readable,
// and on a narrow pane one round at a time, so that nothing is ever too small to read.

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { PlayoffMatch } from '@/lib/definitions';
import { CARD_HEIGHT, CARD_WIDTH, computeMirroredBracketLayout } from '@/lib/playoff-bracket-generator';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { Place } from '../places';
import { Empty, FitText, LiveDot, TeamCrest, useBox } from '../pieces/basics';
import { MatchRow, useSideName } from '../pieces/matches';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { t } from '../text';
import { TableViews } from './TablesScreens';
import { Screen, type ScreenProps } from './Screen';


function CardSide({ m, side, hover, onHover, compact }: { m: SeasonMatch; side: 'a' | 'b'; hover: string | null; onHover: (id: string | null) => void; compact?: boolean }) {
  const { team, text } = useSideName(m, side);
  const score = side === 'a' ? m.scoreA : m.scoreB;
  const won = m.winnerId !== null && m.winnerId === m[side];
  const lost = m.status === 'done' && !won && m.winnerId !== null;
  return (
    <span className={cn('flex items-center min-w-0', compact ? 'gap-1.5 px-1.5 h-[34px]' : 'gap-2 px-2 h-[38px]')} onMouseEnter={() => onHover(m[side])}
      style={{ opacity: lost ? 0.45 : 1, background: hover && hover === m[side] ? 'var(--accent-wash)' : won ? 'linear-gradient(to right, color-mix(in srgb, var(--mark) 15%, transparent), transparent)' : undefined }}>
      <TeamCrest team={team} size={compact ? 22 : 26} />
      {compact
        ? <span className="flex-1 min-w-0" title={text}><FitText text={text} max={12} min={9} lines={2} className={team ? 'font-semibold' : ''} style={{ color: won ? 'var(--mark)' : team ? 'var(--ink)' : 'var(--ink-muted)' }} /></span>
        : <span className={cn('flex-1 min-w-0 truncate', team ? 'font-logik-extended-bold uppercase text-[12px]' : 'text-[12px]')} title={text} style={{ color: won ? 'var(--mark)' : team ? 'var(--ink)' : 'var(--ink-muted)' }}>{text}</span>}
      {score !== null && m.status !== 'bye' && <span className={cn('font-logik-extended-bold tabular-nums', compact ? 'text-[14px]' : 'text-[15px]')} style={{ color: won ? 'var(--mark)' : 'var(--ink-muted)' }}>{score}</span>}
    </span>
  );
}

function BracketCard({ m, hover, onHover, compact }: { m: SeasonMatch; hover: string | null; onHover: (id: string | null) => void; compact?: boolean }) {
  const season = useSeason();
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  return (
    <PlaceLink to={m.place} onMouseLeave={() => onHover(null)} className="block w-full h-full rounded-lg overflow-hidden transition-colors hover:bg-[var(--wash)] focus-visible:ring-2 ring-[var(--accent)] outline-none"
      style={{ border: `1px solid ${live ? 'var(--live)' : 'var(--line)'}`, background: 'color-mix(in srgb, var(--ink) 4%, transparent)' }}>
      <span className={cn('flex items-center gap-1.5 tabular-nums', compact ? 'h-[16px] px-1.5 text-[10.5px]' : 'h-[20px] px-2 text-[11px]')} style={{ color: 'var(--ink-muted)' }}>
        {live && <LiveDot className="w-1.5 h-1.5" />}<span>{m.code}</span>
        <span className="ml-auto truncate">{live ? t('common.live') : w ? (compact ? w.dateShort : `${w.dateShort}, ${w.time}`) : ''}</span>
      </span>
      <CardSide m={m} side="a" hover={hover} onHover={onHover} compact={compact} />
      <span className="block h-px" style={{ background: 'var(--line)' }} />
      <CardSide m={m} side="b" hover={hover} onHover={onHover} compact={compact} />
    </PlaceLink>
  );
}

const asSlot = (s: 'a' | 'b') => (s === 'a' ? 'teamA' as const : 'teamB' as const);
const toLayout = (m: SeasonMatch): PlayoffMatch => ({
  id: m.id, bracketType: (m.side ?? 'upper') as PlayoffMatch['bracketType'], round: m.round, position: m.position, code: m.code ?? undefined, format: 'bo3', status: 'scheduled', createdAt: '', updatedAt: '',
  ...(m.nextWinner ? { nextWinnerMatchId: m.nextWinner.matchId, nextWinnerSlot: asSlot(m.nextWinner.slot) } : {}),
});

/** A round's name: the final, the semifinals, or its number on its side. */
export function roundName(m: Pick<SeasonMatch, 'side' | 'round' | 'nextWinner'>, season: Season): string {
  if (!m.nextWinner && m.side !== 'third_place') return t('bracket.final');
  if (m.side === 'third_place') return t('bracket.third');
  const final = season.bracket.find((x) => !x.nextWinner && x.side !== 'third_place');
  const intoFinal = season.bracket.filter((x) => x.nextWinner?.matchId === final?.id);
  const double = season.bracket.some((x) => x.side === 'lower');
  if (!double && intoFinal.length === 2 && m.nextWinner?.matchId === final?.id) return t('bracket.semi');
  return t(m.side === 'lower' ? 'bracket.lower' : m.side === 'wildcard' ? 'bracket.wildcard' : double ? 'bracket.upper' : 'bracket.round', { n: m.round });
}

/** The live layout, without the empty columns it leaves when one half is deeper than the other. */
function layoutOf(matches: SeasonMatch[]) {
  const l = computeMirroredBracketLayout(matches.filter((m) => m.side !== 'third_place').map(toLayout));
  if (!l.positions.length) return l;
  const left = Math.min(...l.positions.map((p) => p.x));
  const right = Math.max(...l.positions.map((p) => p.x + CARD_WIDTH));
  return {
    ...l, totalWidth: right - left, positions: l.positions.map((p) => ({ ...p, x: p.x - left })), columns: l.columns.map((c) => ({ ...c, x: c.x - left })).filter((c) => c.x >= 0 && c.x < right - left),
    connectors: l.connectors.map((c) => ({ ...c, fromX: c.fromX - left, toX: c.toX - left })),
  };
}

/** The smallest card that stays readable, and when a card has room for the whole date and the logos' font. */
const NARROWEST = 124;
const RICH = 200;

/**
 * The mirrored tree, drawn to its pane: the live layout gives each match its column and its row,
 * and the cards take the width the pane has (narrower ones in a compact form) and spread over its
 * height, so the tree is readable from about 1000 px and fills a tall pane.
 */
function Canvas({ matches, box }: { matches: SeasonMatch[]; box: { w: number; h: number } }) {
  const season = useSeason();
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const layout = useMemo(() => layoutOf(matches), [matches]);
  const step = CARD_WIDTH + 26;
  const rowUnit = CARD_HEIGHT + 10;
  const cols = Math.round((layout.totalWidth - CARD_WIDTH) / step) + 1;
  const leaves = Math.max(1, Math.round((layout.totalHeight - CARD_HEIGHT) / rowUnit) + 1);
  const gap = Math.round(Math.max(14, Math.min(30, box.w * 0.012)));
  const cw = Math.max(NARROWEST, Math.min(300, Math.floor((box.w - 8 - (cols - 1) * gap) / cols)));
  const compact = cw < RICH;
  const ch = compact ? 86 : 98;
  const head = 26;
  const rowH = Math.max(ch + 8, Math.min(ch * 2.4, (box.h - head - 12) / leaves));
  const width = cols * cw + (cols - 1) * gap;
  const height = head + (leaves - 1) * rowH + ch;
  const at = (x: number, y: number) => ({ left: Math.round(x / step) * (cw + gap), top: head + (y / rowUnit) * rowH });
  const placed = layout.positions.map((p) => ({ id: p.match.id, ...at(p.x, p.y) }));
  const where = new Map(placed.map((p) => [p.id, p]));
  return (
    <div className="h-full overflow-auto nav-scroll">
      <div className="relative mx-auto" style={{ width, height, marginTop: Math.max(0, (box.h - height) / 2) }}>
        <svg className="absolute inset-0 pointer-events-none" width={width} height={height} aria-hidden>
          {placed.map((p) => {
            const m = byId.get(p.id);
            const to = m?.nextWinner ? where.get(m.nextWinner.matchId) : undefined;
            if (!m || !to || m.status === 'bye') return null;
            const right = to.left > p.left;
            const x1 = right ? p.left + cw : p.left;
            const x2 = right ? to.left : to.left + cw;
            const y1 = p.top + ch / 2;
            const y2 = to.top + ch / 2;
            const mid = (x1 + x2) / 2;
            return <path key={p.id} d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`} fill="none" stroke="var(--line-strong)" strokeWidth={1.5} />;
          })}
        </svg>
        {layout.columns.map((col, i) => {
          const first = layout.positions.find((p) => p.x === col.x);
          const m = first && byId.get(first.match.id);
          const left = Math.round(col.x / step) * (cw + gap);
          return <div key={i} className="absolute top-0 truncate text-[12px] text-center font-semibold" style={{ left, width: cw, color: col.kind === 'final' ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{m ? roundName(m, season) : ''}</div>;
        })}
        {placed.map((p) => {
          const m = byId.get(p.id);
          if (!m || m.status === 'bye') return null;
          return <div key={m.id} className="absolute" style={{ left: p.left, top: p.top, width: cw, height: ch }}><BracketCard m={m} hover={hover} onHover={setHover} compact={compact} /></div>;
        })}
      </div>
    </div>
  );
}

/** One round at a time, as rows. */
function Rounds({ matches }: { matches: SeasonMatch[] }) {
  const season = useSeason();
  const rounds = useMemo(() => {
    const out = new Map<string, SeasonMatch[]>();
    for (const m of [...matches].sort((a, b) => a.start - b.start)) if (m.status !== 'bye') { const k = roundName(m, season); out.set(k, [...(out.get(k) ?? []), m]); }
    return [...out];
  }, [matches, season]);
  const open = Math.max(0, rounds.findIndex(([, list]) => list.some((m) => m.status !== 'done')));
  const [picked, setPicked] = useState<string | null>(null);
  const current = rounds.find(([k]) => k === picked) ?? rounds[season.champion ? rounds.length - 1 : open];
  return (
    <div>
      <div className="flex gap-x-5 overflow-x-auto nav-noscroll mb-2" role="tablist">
        {rounds.map(([k]) => <button key={k} type="button" role="tab" aria-selected={k === current[0]} onClick={() => setPicked(k)} className={cn('shrink-0 py-2.5 text-sm border-b-2', k === current[0] ? 'font-bold' : 'opacity-70 border-transparent')} style={k === current[0] ? { borderColor: 'var(--accent)' } : undefined}>{k}</button>)}
      </div>
      <div className="grid gap-x-10 md:grid-cols-2">{current[1].map((m) => <MatchRow key={m.id} match={m} tag={m.code ?? undefined} />)}</div>
    </div>
  );
}

export function Bracket({ matches }: { matches: SeasonMatch[] }) {
  const [ref, box] = useBox<HTMLDivElement>();
  // The tree needs every column at its narrowest card; below that, one round at a time.
  const needs = useMemo(() => { const cols = Math.round((layoutOf(matches).totalWidth - CARD_WIDTH) / (CARD_WIDTH + 26)) + 1; return cols * NARROWEST + (cols - 1) * 14 + 8; }, [matches]);
  return (
    <div ref={ref} className="h-full min-h-[320px]">
      {box.w > 0 && (box.w < needs ? <div className="h-full overflow-y-auto nav-scroll px-1"><Rounds matches={matches} /></div> : <Canvas matches={matches} box={box} />)}
    </div>
  );
}

function BracketView({ place, heading, ...props }: ScreenProps & { place: Place; heading: string; views?: boolean }) {
  const season = useSeason();
  const mine = useMyTeam();
  return (
    <Screen {...props} heading={heading} under={props.views === false ? null : <TableViews place={place} />} scroll={false} className="!px-3 !pb-3">
      {season.bracket.length ? <Bracket key={mine?.id ?? ''} matches={season.bracket} /> : <Empty>{t('bracket.empty')}</Empty>}
    </Screen>
  );
}
export const BracketScreen = (props: ScreenProps & { views?: boolean }) => <BracketView {...props} place={{ kind: 'bracket' }} heading={t('places.bracket')} />;
export const LanScreen = (props: ScreenProps & { views?: boolean }) => <BracketView {...props} place={{ kind: 'lan' }} heading={t('places.lan')} />;
