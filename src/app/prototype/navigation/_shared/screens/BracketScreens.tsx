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
import { Empty, LiveDot, TeamCrest, useBox } from '../pieces/basics';
import { MatchRow, useSideName } from '../pieces/matches';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { t } from '../text';
import { TableViews } from './TablesScreens';
import { Screen, type ScreenProps } from './Screen';

const HEAD = 30;
const SMALLEST = 0.78;

function CardSide({ m, side, hover, onHover }: { m: SeasonMatch; side: 'a' | 'b'; hover: string | null; onHover: (id: string | null) => void }) {
  const { team, text } = useSideName(m, side);
  const score = side === 'a' ? m.scoreA : m.scoreB;
  const won = m.winnerId !== null && m.winnerId === m[side];
  const lost = m.status === 'done' && !won && m.winnerId !== null;
  return (
    <span className="flex items-center gap-2 px-2 h-[38px] min-w-0" onMouseEnter={() => onHover(m[side])}
      style={{ opacity: lost ? 0.45 : 1, background: hover && hover === m[side] ? 'var(--accent-wash)' : won ? 'linear-gradient(to right, color-mix(in srgb, var(--mark) 15%, transparent), transparent)' : undefined }}>
      <TeamCrest team={team} size={26} />
      <span className={cn('flex-1 min-w-0 truncate', team ? 'font-logik-extended-bold uppercase text-[12px]' : 'text-[12px]')} title={text} style={{ color: won ? 'var(--mark)' : team ? 'var(--ink)' : 'var(--ink-muted)' }}>{text}</span>
      {score !== null && m.status !== 'bye' && <span className="font-logik-extended-bold tabular-nums text-[15px]" style={{ color: won ? 'var(--mark)' : 'var(--ink-muted)' }}>{score}</span>}
    </span>
  );
}

function BracketCard({ m, hover, onHover }: { m: SeasonMatch; hover: string | null; onHover: (id: string | null) => void }) {
  const season = useSeason();
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  return (
    <PlaceLink to={m.place} onMouseLeave={() => onHover(null)} className="block w-full h-full rounded-lg overflow-hidden transition-colors hover:bg-[var(--wash)] focus-visible:ring-2 ring-[var(--accent)] outline-none"
      style={{ border: `1px solid ${live ? 'var(--live)' : 'var(--line)'}`, background: 'color-mix(in srgb, var(--ink) 4%, transparent)' }}>
      <span className="flex items-center gap-1.5 h-[20px] px-2 text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
        {live && <LiveDot className="w-1.5 h-1.5" />}<span>{m.code}</span>
        <span className="ml-auto">{live ? t('common.live') : w ? `${w.dateShort}, ${w.time}` : ''}</span>
      </span>
      <CardSide m={m} side="a" hover={hover} onHover={onHover} />
      <span className="block h-px" style={{ background: 'var(--line)' }} />
      <CardSide m={m} side="b" hover={hover} onHover={onHover} />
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

function Canvas({ matches, box }: { matches: SeasonMatch[]; box: { w: number; h: number } }) {
  const season = useSeason();
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(matches.map((m) => [m.id, m])), [matches]);
  const layout = useMemo(() => layoutOf(matches), [matches]);
  const width = Math.min(1.6, Math.max(SMALLEST, (box.w - 12) / layout.totalWidth));
  const stretch = Math.min(2.4, Math.max(1, (box.h / width - HEAD - 8) / layout.totalHeight));
  const height = (layout.totalHeight - CARD_HEIGHT) * stretch + CARD_HEIGHT + HEAD;
  const scale = Math.max(SMALLEST, Math.min(width, Math.max(box.h - 8, 0) / height || width));
  return (
    <div className="h-full overflow-auto nav-scroll">
      <div className="mx-auto relative" style={{ width: layout.totalWidth * scale, height: height * scale, marginTop: Math.max(0, (box.h - height * scale) / 2.6) }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: layout.totalWidth, height, transform: `scale(${scale})` }}>
          <svg className="absolute left-0 pointer-events-none" style={{ top: HEAD }} width={layout.totalWidth} height={height - HEAD} aria-hidden>
            {layout.connectors.map((c, i) => {
              const mid = (c.fromX + c.toX) / 2;
              // Connectors meet the cards' middles, which do not stretch with the rows.
              const y = (v: number) => (v - CARD_HEIGHT / 2) * stretch + CARD_HEIGHT / 2;
              return <path key={i} d={`M ${c.fromX} ${y(c.fromY)} C ${mid} ${y(c.fromY)}, ${mid} ${y(c.toY)}, ${c.toX} ${y(c.toY)}`} fill="none" stroke="var(--line-strong)" strokeWidth={1.5} />;
            })}
          </svg>
          {layout.columns.map((col, i) => {
            const first = layout.positions.find((p) => p.x === col.x);
            const m = first && byId.get(first.match.id);
            return <div key={i} className="absolute top-0 text-[12px] text-center font-semibold" style={{ left: col.x, width: CARD_WIDTH, color: col.kind === 'final' ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{m ? roundName(m, season) : ''}</div>;
          })}
          {layout.positions.map((p) => {
            const m = byId.get(p.match.id);
            if (!m || m.status === 'bye') return null;
            return <div key={m.id} className="absolute" style={{ left: p.x, top: p.y * stretch + HEAD, width: CARD_WIDTH, height: CARD_HEIGHT }}><BracketCard m={m} hover={hover} onHover={setHover} /></div>;
          })}
        </div>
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
  const needs = useMemo(() => layoutOf(matches).totalWidth * SMALLEST, [matches]);
  return (
    <div ref={ref} className="h-full min-h-[320px]">
      {box.w > 0 && (box.w < Math.min(needs, 1700) ? <div className="h-full overflow-y-auto nav-scroll px-1"><Rounds matches={matches} /></div> : <Canvas matches={matches} box={box} />)}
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
