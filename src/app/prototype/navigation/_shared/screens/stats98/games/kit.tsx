'use client';

// What the quick games share: a seed (the first game of a day is the same for everybody), the best
// result kept in this browser, the line on top, the keys, and a field that suggests names.

import { RotateCcw } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { metric, type MetricKey } from '@/features/stats/domain/metrics';
import type { Model, PlayerX, TeamX } from '@/features/stats/domain/model';
import { cn } from '@/lib/utils';
import { useSeason } from '../../../context';
import { useKept } from '../../../kept';
import { Big, Crest, Face, HeroIcon, heroName, MARK, Muted, pct, showAvg, topHero, topHeroOfTeam } from '../parts';

export type Rnd = () => number;
export const rng = (seed: number): Rnd => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const shuffle = <T,>(list: readonly T[], r: Rnd): T[] => { const b = [...list]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const one = <T,>(list: readonly T[], r: Rnd): T => list[Math.floor(r() * list.length)];
export const norm = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export interface Game { seed: number; again: () => void; best: number; /** Keeps a result; `low` when fewer is better. */ submit: (v: number, low?: boolean) => void }
export const bestKey = (id: string, tournament: string) => `nav-game-${tournament}-${id}`;
export function useGame(id: string): Game {
  const season = useSeason();
  const [seed, setSeed] = useState(() => { const d = new Date(); let h = d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; });
  const [best, keep] = useKept(bestKey(id, season.world.bundle.id), 0);
  return { seed, best, again: () => setSeed(Math.floor(Math.random() * 2 ** 31)), submit: (v, low) => { if (!best || (low ? v < best : v > best)) keep(v); } };
}

/** The goal in one line on the left, the numbers and a new game on the right. */
export function Top({ goal, stats, again, children }: { goal: string; stats: readonly (readonly [string, React.ReactNode])[]; again?: () => void; children?: React.ReactNode }) {
  return (
    <div className="pt-4 flex flex-wrap items-center gap-x-10 gap-y-2 shrink-0">
      <div className="flex-1 basis-[320px] min-w-0"><Big text={goal} max={27} min={14} lines={2} /></div>
      {children}
      {stats.map(([label, v]) => <span key={label} className="flex items-baseline gap-2 whitespace-nowrap"><Muted>{label}</Muted><b className="font-logik-extended-bold tabular-nums text-[24px]">{v}</b></span>)}
      {again && <button type="button" className="sx-quiet" onClick={again}><RotateCcw className="w-4 h-4" />Od nowa</button>}
    </div>
  );
}
export function Over({ title, sub, again, more }: { title: string; sub?: React.ReactNode; again: () => void; more?: React.ReactNode }) {
  return <div role="status" className="ov-pop min-w-0"><Big text={title} max={44} min={18} style={MARK} />{sub && <p className="mt-1 text-[16px]">{sub}</p>}<div className="mt-4 flex flex-wrap items-center gap-6"><button type="button" className="sx-btn" onClick={again}>Jeszcze raz</button>{more}</div></div>;
}
export const Hearts = ({ left, of }: { left: number; of: number }) => <span aria-label={`Szanse: ${left} z ${of}`} className="inline-flex gap-1.5">{Array.from({ length: of }, (_, i) => <span key={i} style={{ width: 18, height: 6, background: i < left ? 'var(--accent)' : 'var(--line-strong)', transform: 'skewX(-20deg)' }} />)}</span>;

/** Keys of a game: they come before the frame's own shortcuts; the handler says whether it used one. */
export function useKeys(handler: (e: KeyboardEvent) => boolean | void): void {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))) return; if (latest.current(e)) { e.preventDefault(); e.stopPropagation(); } };
    window.addEventListener('keydown', on, true);
    return () => window.removeEventListener('keydown', on, true);
  }, []);
}

export interface Item { id: string; name: string; player?: PlayerX; team?: TeamX; hero?: number }
export const playerItem = (p: PlayerX): Item => ({ id: p.id, name: p.name, player: p });
export const teamItem = (x: TeamX): Item => ({ id: x.id, name: x.name, team: x });
export const heroItem = (id: number): Item => ({ id: String(id), name: heroName(id), hero: id });
export const heroOf = (x: Item): number => x.hero ?? (x.player ? topHero(x.player) : topHeroOfTeam(x.team));
export function Pic({ x, size }: { x: Item; size: number }) { return x.player ? <Face p={x.player} size={size} /> : x.team ? <Crest x={x.team} size={size} /> : <HeroIcon heroId={x.hero!} size={size} />; }

/** Type a few letters, take a name; Enter takes the first. */
export function Field({ items, onPick, placeholder, up, n = 6, autoFocus }: { items: Item[]; onPick: (id: string) => void; placeholder: string; up?: boolean; n?: number; autoFocus?: boolean }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const list = useMemo(() => { const k = norm(q.trim()); return k ? items.filter((x) => norm(x.name).includes(k)).sort((a, b) => Number(norm(b.name).startsWith(k)) - Number(norm(a.name).startsWith(k)) || a.name.localeCompare(b.name)).slice(0, n) : []; }, [q, items, n]);
  const take = (id: string) => { onPick(id); setQ(''); setAt(0); };
  return (
    <div className="relative w-full">
      <input className="sx-field" value={q} autoFocus={autoFocus} placeholder={placeholder} aria-label={placeholder} spellCheck={false} autoComplete="off" onChange={(e) => { setQ(e.target.value); setAt(0); }}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && list[at]) take(list[at].id); else if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(list.length - 1, at + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(0, at - 1)); } else if (e.key === 'Escape') setQ(''); }} />
      {list.length > 0 && <ul className={cn('absolute inset-x-0 z-20', up ? 'bottom-full' : 'top-full')} style={{ background: 'var(--surface)', boxShadow: '0 14px 34px rgba(0,0,0,.4)' }}>{list.map((x, i) => <li key={x.id} className="h-[46px]" style={{ background: i === at ? 'var(--accent-wash)' : undefined }}><button type="button" className="sx-row px-3" onMouseEnter={() => setAt(i)} onClick={() => take(x.id)}><Pic x={x} size={32} /><span className="flex-1 truncate font-bold text-[16px]">{x.name}</span></button></li>)}</ul>}
    </div>
  );
}

export interface Deck { id: string; ask: string; fmt: (v: number) => string; facts: { x: Item; v: number }[] }
/** Things of the season with one number each: what "higher or lower" and "in order" draw from. */
export function decksOf(model: Model): Deck[] {
  const q = model.players.filter((p) => p.games >= model.minGames);
  const heroes = model.heroes.filter((h) => h.contest > 0);
  const teams = model.teams.filter((t) => t.games.length > 1);
  const avg = (k: MetricKey, ask: string): Deck => ({ id: k, ask, fmt: (v) => showAvg(k, v), facts: q.filter((p) => p.agg[k].avg != null).map((p) => ({ x: playerItem(p), v: p.agg[k].avg! })) });
  const best = (k: MetricKey, ask: string): Deck => ({ id: `b-${k}`, ask, fmt: metric(k).fmt, facts: q.filter((p) => p.agg[k].best).map((p) => ({ x: playerItem(p), v: metric(k).get(p.agg[k].best!) })) });
  return [
    avg('kills', 'zabójstw na grę'), avg('assists', 'asyst na grę'), avg('deaths', 'śmierci na grę'), avg('gpm', 'złota na minutę'), avg('lastHits', 'last hitów na grę'), avg('score', 'punktów fantasy na grę'),
    best('kills', 'zabójstw w najlepszej grze'), best('heroDamage', 'obrażeń w najlepszej grze'), best('netWorth', 'złota w najlepszej grze'),
    { id: 'picks', ask: 'picków w turnieju', fmt: String, facts: heroes.map((h) => ({ x: heroItem(h.heroId), v: h.picks })) },
    { id: 'bans', ask: 'banów w turnieju', fmt: String, facts: heroes.map((h) => ({ x: heroItem(h.heroId), v: h.bans })) },
    { id: 't-kills', ask: 'zabójstw drużyny na grę', fmt: (v: number) => v.toFixed(1), facts: teams.map((t) => ({ x: teamItem(t), v: t.avg.kills })) },
    { id: 't-wr', ask: 'wygranych gier', fmt: pct, facts: teams.map((t) => ({ x: teamItem(t), v: t.wr })) },
  ].filter((d) => new Set(d.facts.map((f) => d.fmt(f.v))).size >= 6);
}
