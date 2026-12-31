'use client';

// Pieces of Statystyki's overview (WP-91): heroes that stand on the page itself, big numbers, faces
// that link to their people, and the clock that turns a stage's pages.

import { ChevronRight } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PlayerX, TeamX } from '@/features/stats/domain/model';
import { getHeroData } from '@/lib/hero-mapping';
import { heroName, heroRender } from '@/lib/stats-lab/heroes';
import { cn } from '@/lib/utils';
import { useSeason } from '../../context';
import { RENDERS } from '../../fixtures/renders';
import { PlaceLink, useReducedMotion } from '../../nav';
import { FitText, PlayerAvatar, TeamCrest } from '../../pieces/basics';
import type { Place } from '../../places';
import type { Season } from '../../season/season';
import { HeroBody } from './heroMotion';
import './overview.css';

export const MUTED = { color: 'var(--ink-muted)' } as const;
export const HEAD = { color: 'var(--ink-heading)' } as const;
export const TITLE = { color: 'var(--ink-title)' } as const;
export const MARK = { color: 'var(--mark)' } as const;
export const statsPage = (id: string): Place => ({ kind: 'stats-page', id });
export interface Size { w: number; h: number }

const renderOf = (heroId: number) => RENDERS[getHeroData(heroId)?.name.replace('npc_dota_hero_', '') ?? ''];
const sized = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

/**
 * A hero's full figure. It stands on the bottom edge of its box, as large as the box lets it be
 * (`wide`: how far past the box's sides it may reach, 1 is not at all); with `face` it is a close-up
 * instead, the face at that point of the box ([x, y] from 0 to 1) and the figure `zoom` boxes tall.
 */
export function Figure({ heroId, className, style, face, zoom = 1.5, wide = 1, at = 0.5, w = 1080, lead }: {
  heroId: number; className?: string; style?: React.CSSProperties; face?: readonly [number, number]; zoom?: number; wide?: number; at?: number; w?: 640 | 1080;
  /** It moves by itself, as the page's main hero, whatever its size (else: only a large whole figure does). */
  lead?: boolean;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const src = heroRender(heroId);
  const r = renderOf(heroId);
  const name = getHeroData(heroId)?.name.replace('npc_dota_hero_', '') ?? '';
  // The hero that stood here before, dissolving while the next one comes.
  const last = useRef<{ id: number; vars: React.CSSProperties } | null>(null);
  const [gone, setGone] = useState<{ id: number; vars: React.CSSProperties } | null>(null);
  const varsRef = useRef<React.CSSProperties>({});
  useLayoutEffect(() => {
    const was = last.current;
    last.current = { id: heroId, vars: varsRef.current };
    if (!was || was.id === heroId) return;
    setGone(was);
    const timer = window.setTimeout(() => setGone(null), 260);
    return () => window.clearTimeout(timer);
  }, [heroId]);
  if (!src || !r) return null;
  const [l, top, right, bottom, fx, fy, a = 1] = r;
  const vars = {
    '--bw': (right - l) / 100, '--bh': (bottom - top) / 100, '--cx': (l + right) / 200, '--b': bottom / 100, '--a': a, '--fx': fx / 100, '--fy': fy / 100,
    '--wide': wide, '--at': at, '--zoom': zoom, ...(face ? { '--px': face[0], '--py': face[1] } : {}),
  } as React.CSSProperties;
  varsRef.current = vars;
  const old = gone && gone.id !== heroId ? heroRender(gone.id) : null;
  return (
    <span ref={host} aria-hidden className={cn('ov-fig', className)} data-face={face ? '' : undefined} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {old && gone && <span key={`old ${old}`} className="ov-body" data-out=""><img src={sized(old, w)} alt="" draggable={false} style={gone.vars} /></span>}
      <HeroBody key={src} src={sized(src, w)} name={name} main={lead ?? (w === 1080 && !face)} vars={vars} host={host} />
    </span>
  );
}
/** Fetches the figures a stage will turn to next, so none arrives late. */
export function useWarmFigures(heroes: readonly number[], w: number): void {
  const key = heroes.filter(Boolean).join();
  useEffect(() => {
    const timer = window.setTimeout(() => { for (const id of key.split(',')) { const src = id && heroRender(Number(id)); if (src) new Image().src = sized(src, w); } }, 1500);
    return () => window.clearTimeout(timer);
  }, [key, w]);
}

/** Where the stats model's people, teams and heroes live in the prototype. */
export function usePlaces() {
  const season = useSeason();
  return useMemo(() => placesOf(season), [season]);
}
const placesOf = (season: Season) => ({
  player: (p: PlayerX | undefined): Place | undefined => (p ? season.world.playerById.get(p.id)?.place : undefined),
  team: (x: TeamX | undefined): Place | undefined => (x ? season.team(x.id)?.place ?? undefined : undefined),
  match: (id: string): Place | undefined => season.match(id)?.place,
});

/** A link when there is somewhere to go. */
export function To({ to, children, className, style, ...rest }: { to?: Place; children: React.ReactNode; className?: string; style?: React.CSSProperties } & Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'style' | 'onClick'>) {
  return to ? <PlaceLink to={to} className={cn('ov-to', className)} style={style} {...rest}>{children}</PlaceLink> : <span className={className} style={style} {...rest}>{children}</span>;
}
export const Face = ({ p, size, ring, className }: { p: PlayerX | undefined; size: number; ring?: string; className?: string }) => <PlayerAvatar player={p ? { name: p.name, avatar: p.avatar } : null} size={size} ring={ring} className={className} />;
export const Crest = ({ x, size, className }: { x: TeamX | undefined; size: number; className?: string }) => <TeamCrest team={x ? { name: x.name, tag: x.tag ?? null, logoUrl: x.logoUrl ?? null } : null} size={size} className={className} />;

type BigProps = { text: string; max: number; min?: number; lines?: number; className?: string; style?: React.CSSProperties };
/** A number or a name in the heading font, as large as its room allows. */
export function Big({ text, max, min = 12, lines = 1, className, style }: BigProps) {
  const look = { color: 'var(--ink-title)', ...style };
  if (lines > 1) return <FitText text={text} max={Math.round(max)} min={min} lines={lines} className={cn('font-logik-extended-bold tabular-nums', className)} style={look} />;
  return <OneLine text={text} max={Math.round(max)} min={min} className={cn('font-logik-extended-bold tabular-nums', className)} style={look} />;
}
/** One line, shrunk by its width only: a heading font with tall letters (Wiosenna's) keeps its size. */
function OneLine({ text, max, min, className, style }: { text: string; max: number; min: number; className?: string; style?: React.CSSProperties }) {
  const box = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const [b, l] = [box.current, line.current];
    if (!b || !l) return;
    const fit = () => {
      if (!b.clientWidth) return;
      b.style.fontSize = `${max}px`;
      const need = l.offsetWidth;
      if (need > b.clientWidth) b.style.fontSize = `${Math.max(min, Math.floor((max * b.clientWidth * 10) / need) / 10)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b.parentElement ?? b);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [text, max, min]);
  return <span ref={box} className={cn('block w-full whitespace-nowrap leading-[1.1]', className)} style={{ fontSize: max, ...style }}><span ref={line} className="inline-block">{text}</span></span>;
}

/** What a stage shows (left) and the way to its page (right). */
export function StageHead({ children, to, link, className }: { children?: React.ReactNode; to?: Place; link?: string; className?: string }) {
  return (
    <div className={cn('relative z-10 flex items-start gap-6', className)}>
      <div className="flex-1 min-w-0">{children}</div>
      {to && link && <PlaceLink to={to} className="ov-more group shrink-0">{link}<ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></PlaceLink>}
    </div>
  );
}
export const Kicker = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={cn('text-[14px] leading-snug', className)} style={MUTED}>{children}</p>;

/**
 * Which of n things a stage shows, turning every `ms`. The place is remembered while the page is
 * open, so a stage that comes back goes on from the next one instead of starting again.
 */
const memory = new Map<string, number>();
export function useTurn(key: string, n: number, ms: number, held: boolean): [number, (i: number) => void] {
  const reduced = useReducedMotion();
  const [i, setI] = useState(() => (memory.get(key) ?? 0) % Math.max(1, n));
  useEffect(() => { memory.set(key, i + 1); }, [key, i]);
  useEffect(() => {
    if (held || reduced || n < 2) return;
    const timer = window.setTimeout(() => setI((x) => (x + 1) % n), ms);
    return () => window.clearTimeout(timer);
  }, [i, n, ms, held, reduced]);
  return [Math.min(i, Math.max(0, n - 1)), setI];
}

/** The things a stage turns through, by name; the current one is lit. */
export function Turns({ items, on, pick, className }: { items: { key: string; label: string; value?: string }[]; on: number; pick: (i: number) => void; className?: string }) {
  return (
    <div className={cn('ov-turns', className)}>
      {items.map((x, i) => (
        <button key={x.key} type="button" aria-pressed={i === on} onClick={() => pick(i)} onMouseEnter={() => pick(i)}>
          {x.value && <b className="font-logik-extended-bold tabular-nums">{x.value}</b>}<span>{x.label}</span>
        </button>
      ))}
    </div>
  );
}
export { heroName };
