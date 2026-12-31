'use client';

// Design round 10 (WP-98): the parts every new stats page is made of, on top of the overview's kit.
// One switch (words, underlined), one row of crests, one list, one line chart; no boxes.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { metric, type MetricKey } from '@/features/stats/domain/metrics';
import type { PlayerX, TeamX } from '@/features/stats/domain/model';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { cn } from '@/lib/utils';
import { useIsLight, usePersona, useSeason } from '../../context';
import { teamColor } from '../../fixtures/crests';
import { mist } from '../../mist';
import { HeroIcon, useBox } from '../../pieces/basics';
import { hubOf, type Hub } from '../overview/data';
import { Big, Crest, Face, Figure, heroName, MARK, MUTED, To, usePlaces } from '../overview/kit';
import type { Place } from '../../places';
import './sx.css';

export * from '../overview/kit';
export { HeroIcon, hubOf, type Hub, type PlayerX, type TeamX, type MetricKey, metric, ROLE_LABEL };

export interface S { w: number; h: number; phone: boolean; low: boolean }
/** The page under the tabs: fills the window on a computer, flows on a phone. */
export function Page({ children, className }: { children: (s: S, hub: Hub) => React.ReactNode; className?: string }) {
  const hub = useHub();
  const light = useIsLight();
  const [ref, box] = useBox<HTMLDivElement>();
  const phone = box.w > 0 && box.w < 1024;
  return (
    <div ref={ref} className={cn('ov sx', className)} style={{ ['--b' as string]: light ? '#12626d' : '#e3b341', ...(light ? { ['--win' as string]: '#1a7446', ['--loss' as string]: '#b52f20' } : {}) }}>
      {box.w > 0 && children({ w: box.w, h: box.h, phone, low: box.h < 760 }, hub)}
    </div>
  );
}
export const useHub = (): Hub => hubOf(useSeason());

/** One switch for every page: words, the chosen one underlined. */
export function Words<T extends string>({ items, on, pick, className, label }: { items: readonly (readonly [T, string])[]; on: T; pick: (v: T) => void; className?: string; label?: string }) {
  return <div role="group" aria-label={label} data-keep="" className={cn('sx-words', className)}>{items.map(([v, text]) => <button key={v} type="button" aria-pressed={v === on} onClick={() => { if (v !== on) mist(() => pick(v)); }}>{text}</button>)}</div>;
}
export const ROLE_ITEMS = [['', 'Wszyscy'], ['Carry', 'Carry'], ['Mid', 'Mid'], ['Offlane', 'Offlane'], ['Soft Support', 'Soft support'], ['Hard Support', 'Hard support']] as const;

export function H({ children, className, style }: { children: string; className?: string; style?: React.CSSProperties }) {
  return <h2 className={cn('font-bold text-[14px]', className)} style={{ color: 'var(--ink-heading)', ...style }}>{children}</h2>;
}
export const Muted = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={className} style={MUTED}>{children}</span>;

/** A hero on the page, on its own shadow. */
export function Stand({ heroId, w, h, wide = 1.1, className, i = 0, melt, big, style }: { heroId: number; w: number | string; h: number | string; wide?: number; className?: string; i?: number; melt?: boolean; big?: boolean; style?: React.CSSProperties }) {
  return (
    <span className={cn('sx-stand ov-up relative block shrink-0', className)} style={{ width: w, height: h, ['--i' as string]: i, ...style }}>
      {!melt && <span className="ov-floor" style={{ left: '10%', right: '10%', bottom: -10, height: 26 }} />}
      {heroId > 0 && <Figure heroId={heroId} w={big ? 1080 : 640} wide={wide} className={cn('ov-shade', melt && 'ov-melt')} />}
    </span>
  );
}
export const topHero = (p: PlayerX | undefined): number => p?.heroes.find((h) => h.heroId)?.heroId ?? 0;
export const topHeroOfTeam = (x: TeamX | undefined): number => x?.heroPicks.find((h) => h.heroId)?.heroId ?? 0;

/** A team's colour, dark enough to read on a light page. */
export function useTeamColor(): (id: string | undefined) => string {
  const season = useSeason();
  const light = useIsLight();
  return useMemo(() => (id) => { const x = id ? season.team(id) : null; const c = x ? teamColor(x) : 'var(--accent)'; return light ? `color-mix(in srgb, ${c} 74%, #000)` : c; }, [season, light]);
}

// -- Lists -------------------------------------------------------------------------------------------

export interface RowT { id: string; place?: number | string; player?: PlayerX; team?: TeamX; hero?: number; name: string; sub?: string; value?: React.ReactNode; bar?: number; color?: string; to?: Place }
export function Rows({ rows, h = 44, cols = 1, on, pick, hover, className, gap = 40 }: { rows: RowT[]; h?: number; cols?: number; on?: string; pick?: (id: string) => void; hover?: boolean; className?: string; gap?: number }) {
  const at = usePlaces();
  const face = Math.min(36, h - 10);
  return (
    <ol data-keep={pick ? '' : undefined} className={cn('grid', className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.ceil(rows.length / cols)}, ${h}px)`, gridAutoFlow: 'column', columnGap: gap }}>
      {rows.map((r) => {
        const inner = (
          <>
            {r.place !== undefined && <span className="w-6 text-right tabular-nums shrink-0" style={MUTED}>{r.place}</span>}
            {r.player ? <Face p={r.player} size={face} /> : r.team ? <Crest x={r.team} size={face} /> : r.hero ? <HeroIcon heroId={r.hero} size={face} /> : null}
            <span className="flex-1 min-w-0"><Big text={r.name} max={16} min={9} className="ov-name !font-semibold" style={{ color: 'var(--ink)' }} />{r.sub && h >= 40 && <Big text={r.sub} max={12.5} min={9} style={{ ...MUTED, fontFamily: 'inherit', fontWeight: 400 }} />}</span>
            {r.value !== undefined && <span className="font-logik-extended-bold tabular-nums text-[16px] shrink-0">{r.value}</span>}
          </>
        );
        return (
          <li key={r.id} className="sx-li" data-on={on === r.id ? '' : undefined}>
            {pick ? <button type="button" aria-pressed={on === r.id} className="sx-row" onClick={() => { if (on !== r.id) mist(() => pick(r.id)); }} onMouseEnter={hover ? () => pick(r.id) : undefined}>{inner}</button>
              : <To to={r.to ?? (r.player ? at.player(r.player) : r.team ? at.team(r.team) : undefined)} className="sx-row">{inner}</To>}
            {r.bar !== undefined && <span aria-hidden className="sx-bar ov-draw" style={{ width: `${Math.max(0, Math.min(1, r.bar)) * 100}%`, ['--c' as string]: r.color }} />}
          </li>
        );
      })}
    </ol>
  );
}

/** A long list by pages: the rows of this one, their first place, and the two arrows. */
export function usePager<T>(list: readonly T[], per: number, key = ''): { rows: T[]; from: number; pager: React.ReactNode } {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [key, per]);
  const n = Math.max(1, Math.ceil(list.length / Math.max(1, per)));
  const at = Math.min(page, n - 1);
  const pager = n < 2 ? null : (
    <span data-keep="" className="inline-flex items-center gap-2 tabular-nums">
      <button type="button" aria-label="Poprzednie" className="sx-quiet" disabled={!at} onClick={() => mist(() => setPage(at - 1))}><ChevronLeft className="w-5 h-5" /></button>
      <Muted>{at + 1} z {n}</Muted>
      <button type="button" aria-label="Następne" className="sx-quiet" disabled={at >= n - 1} onClick={() => mist(() => setPage(at + 1))}><ChevronRight className="w-5 h-5" /></button>
    </span>
  );
  return { rows: list.slice(at * per, (at + 1) * per), from: at * per, pager };
}

// -- Choosing a team or a player -----------------------------------------------------------------------

export function Crests({ on, pick, size = 38, teams, className, off }: { on?: string; pick: (id: string) => void; size?: number; teams?: TeamX[]; className?: string; off?: string }) {
  const hub = useHub();
  const list = teams ?? hub.model.teams.filter((x) => x.games.length);
  return <div data-keep="" className={cn('sx-crests', className)}>{list.map((x) => <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={x.id === on} disabled={x.id === off} onClick={() => { if (x.id !== on) mist(() => pick(x.id)); }}><Crest x={x} size={size} /></button>)}</div>;
}
/** The chosen player or team, remembered from version to version while the page is open. */
const chosen = new Map<string, string>();
export function usePerson(): [PlayerX | undefined, (id: string) => void] {
  const hub = useHub();
  const me = usePersona().player?.id;
  const key = `p${hub.model.ds.tournamentId}`;
  const [id, set] = useState(() => chosen.get(key) ?? me ?? hub.ranks[1]?.rows[0]?.id ?? '');
  const p = hub.model.playerById.get(id);
  return [p?.games ? p : hub.ranks[0]?.rows[0]?.player, (v) => { chosen.set(key, v); set(v); }];
}
export function useTeamPick(): [TeamX | undefined, (id: string) => void] {
  const hub = useHub();
  const me = usePersona().player?.teamId;
  const key = `t${hub.model.ds.tournamentId}`;
  const [id, set] = useState(() => chosen.get(key) ?? me ?? hub.elo[0]?.team.id ?? '');
  const x = hub.model.teamById.get(id);
  return [x?.games.length ? x : hub.elo[0]?.team, (v) => { chosen.set(key, v); set(v); }];
}
/** The teams, and under them the five of the chosen one by name. */
export function PersonPick({ p, pick, phone }: { p: PlayerX; pick: (id: string) => void; phone?: boolean }) {
  const hub = useHub();
  const [team, setTeam] = useState(p.team?.id);
  useEffect(() => setTeam(p.team?.id), [p]);
  const five = hub.model.players.filter((x) => x.team?.id === team && x.games);
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-1">
      <Crests on={team} pick={(id) => { setTeam(id); const first = hub.model.players.find((x) => x.team?.id === id && x.games); if (first) pick(first.id); }} size={phone ? 32 : 30} />
      <Words items={five.map((x) => [x.id, x.name] as const)} on={p.id} pick={pick} />
    </div>
  );
}

// -- Numbers ---------------------------------------------------------------------------------------------

export const showAvg = (key: MetricKey, v: number): string => { const m = metric(key); return m.fmt === metric('kp').fmt ? m.fmt(v) : m.avgDigits > 0 && v < 100 ? v.toFixed(1) : m.fmt(v); };
export function Num({ v, label, max = 26, style }: { v: React.ReactNode; label: string; max?: number; style?: React.CSSProperties }) {
  return <span className="min-w-0 block"><span className="block font-logik-extended-bold tabular-nums leading-none whitespace-nowrap" style={{ fontSize: max, color: 'var(--ink-title)', ...style }}>{v}</span><span className="block text-[13px] mt-1" style={MUTED}>{label}</span></span>;
}
/** Two shares of one line: the left in the accent, the right in the second colour. */
export const Versus = ({ a, h = 5, ca = 'var(--mark)', cb = 'var(--b)' }: { a: number; h?: number; ca?: string; cb?: string }) => <span aria-hidden className="flex gap-1 w-full" style={{ height: h }}><span style={{ width: `${a * 100}%`, background: ca, transition: 'width 300ms' }} /><span className="flex-1" style={{ background: cb }} /></span>;
export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const wins = (w: number, l: number) => `${w}:${l}`;

/** Smooth line through points. */
export function line(pts: readonly (readonly [number, number])[]): string {
  return pts.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = pts[i - 1]; const m = (x - a) * 0.42; return `C${(a + m).toFixed(1)} ${b.toFixed(1)} ${(x - m).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
}
/** Labels pushed apart so none covers another; in the same order as given. */
export function apart(ys: number[], gap: number, top: number, bottom: number): number[] {
  const o = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 0; k < o.length; k++) o[k].y = Math.max(k ? o[k - 1].y + gap : top, o[k].y);
  for (let k = o.length - 1; k >= 0; k--) o[k].y = Math.min(k < o.length - 1 ? o[k + 1].y - gap : bottom, o[k].y);
  const out = [...ys];
  for (const x of o) out[x.i] = x.y;
  return out;
}
export const Mark = ({ children }: { children: React.ReactNode }) => <b style={MARK}>{children}</b>;
export const nameOfHero = (id: number) => heroName(id);
