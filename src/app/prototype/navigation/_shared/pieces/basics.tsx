'use client';

// Small pieces every screen uses: the pane a screen lives in, headings, crests, faces, heroes.

import React, { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { heroIcon, heroImg, heroName } from '@/lib/stats-lab/heroes';
import { fullAvatar } from '@/components/stats-lab/kit';
import { useFitText } from '@/components/teams-section/fit';
import { useTournament } from '@/context/TournamentContext';
import { crestSrc } from '../fixtures/crests';
import { t } from '../text';
import type { Player, Team } from '../season/world';

/**
 * A container for screens: responsive classes inside it (`md:`, `lg:`…) follow its width, not the
 * window's. Every screen already brings one; a design uses it for its own responsive parts.
 */
export const Pane = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function Pane({ className, ...rest }, ref) {
  return <div ref={ref} className={cn('pane h-full w-full min-w-0 min-h-0', className)} {...rest} />;
});

/** The size of an element, measured; zero before it is on the page. */
export function useBox<T extends HTMLElement>(): [React.RefObject<T>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box];
}

/** A screen's heading, in the site's way. The focus lands here after a move. */
export function ScreenTitle({ children, className, small }: { children: string; className?: string; small?: boolean }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const max = small || (box.w > 0 && box.w < 480) ? 30 : box.w > 0 && box.w < 760 ? 40 : 58;
  return (
    <div ref={ref} className={className}>
    <h1 data-screen-title tabIndex={-1}
      className={cn('font-logik-extended-bold uppercase tracking-tight text-center leading-[1.02]', small ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl md:text-6xl')}
      style={{ color: 'var(--ink-title)' }}>
      <FitText text={children} max={max} min={16} lines={2} />
    </h1>
    </div>
  );
}

/** A label on a hairline that starts in the accent, as in the live teams section. */
export function Label({ children, right, color: asked = 'var(--accent)', className }: { children: React.ReactNode; right?: React.ReactNode; color?: string; className?: string }) {
  // A team's own colour (a yellow logo) can vanish on a light page: it is darkened towards the text there.
  const light = useTournament().theme?.themeStyle === 'light';
  const color = light && asked.includes('--team') ? `color-mix(in srgb, ${asked} 45%, var(--ink))` : asked;
  return (
    <div className={cn('mb-2', className)}>
      <div className="flex items-baseline gap-2 min-h-[18px]">
        <h2 className="text-[12px] font-logik-extended-bold uppercase tracking-[0.2em]" style={{ color }}>{children}</h2>
        {right !== undefined && <span className="ml-auto text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{right}</span>}
      </div>
      <div className="relative h-px mt-1.5" style={{ background: 'var(--line)' }}><span className="absolute left-0 top-0 h-px w-10" style={{ background: color }} /></div>
    </div>
  );
}

/** Nothing here yet: one quiet line, in the middle of what it fills. */
export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('h-full min-h-[8rem] flex items-center justify-center text-center px-6 text-base', className)} style={{ color: 'var(--ink-muted)' }}>{children}</p>;
}

/** Text that shrinks until it fits its box; never cut off. */
export function FitText({ text, max, min = 10, lines = 1, className, style }: { text: string; max: number; min?: number; lines?: number; className?: string; style?: React.CSSProperties }) {
  const ref = useFitText<HTMLSpanElement>(text, max, min, lines, 1.1);
  return <span ref={ref} className={cn('block w-full overflow-hidden', className)} style={style}>{text}</span>;
}

type Pic = { className?: string; style?: React.CSSProperties };

/** An image that shows its stand-in when it has no address or does not load. */
function Picture({ src, alt, fallback, className, style, hero }: Pic & { src: string | null | undefined; alt: string; fallback: React.ReactNode; hero?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} data-hero={hero ? '' : undefined} draggable={false} loading="lazy" decoding="async" onError={() => setFailed(src)} className={cn('select-none', className)} style={style} />;
}

const initials = (name: string) => {
  const p = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
  return `${p[0]?.[0] ?? '?'}${p[1]?.[0] ?? ''}`.toUpperCase();
};

/** A team's logo, square. `alt` is empty by default because the name usually stands beside it. */
export function TeamCrest({ team, size = 28, className, alt = '' }: { team: Pick<Team, 'name' | 'logoUrl' | 'tag'> | null | undefined; size?: number; className?: string; alt?: string }) {
  const style = { width: size, height: size };
  return (
    <Picture src={team?.logoUrl && crestSrc(team.logoUrl, size > 128)} alt={alt} className={cn('object-contain shrink-0', className)} style={style}
      fallback={<span aria-hidden className={cn('shrink-0 inline-flex items-center justify-center font-bold', className)} style={{ ...style, background: 'var(--wash)', color: 'var(--ink-muted)', fontSize: Math.max(8, size * 0.34) }}>{team ? (team.tag || initials(team.name)).slice(0, 3) : '?'}</span>} />
  );
}

export function PlayerAvatar({ player, size = 32, className, ring }: { player: { name: string; avatar: string | null | undefined } | Player | null | undefined; size?: number; className?: string; ring?: string }) {
  const style: React.CSSProperties = { width: size, height: size, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined };
  const src = player?.avatar ? (size > 56 ? fullAvatar(player.avatar) : player.avatar) : null;
  return (
    <Picture src={src} alt="" className={cn('rounded-full object-cover shrink-0', className)} style={style}
      fallback={<span aria-hidden className={cn('rounded-full shrink-0 inline-flex items-center justify-center font-bold', className)} style={{ ...style, background: 'var(--accent-wash)', color: 'var(--ink)', fontSize: Math.max(9, size * 0.36) }}>{player ? initials(player.name) : ''}</span>} />
  );
}

/** A hero's square icon. */
export function HeroIcon({ heroId, size = 24, className }: { heroId: number; size?: number; className?: string }) {
  return <Picture hero src={heroId ? heroIcon(heroId) : null} alt={heroId ? heroName(heroId) : ''} className={cn('shrink-0 object-cover', className)} style={{ width: size, height: size }} fallback={<span aria-hidden className={cn('shrink-0 inline-block', className)} style={{ width: size, height: size, background: 'var(--wash)' }} />} />;
}
/** A hero's wide portrait (16:9). */
export function HeroWide({ heroId, width = 64, className, style }: { heroId: number; width?: number | string; className?: string; style?: React.CSSProperties }) {
  const box: React.CSSProperties = { width, aspectRatio: '16 / 9', ...style };
  return <Picture hero src={heroId ? heroImg(heroId) : null} alt={heroId ? heroName(heroId) : ''} className={cn('shrink-0 object-cover', className)} style={box} fallback={<span aria-hidden className={cn('shrink-0 inline-block', className)} style={{ ...box, background: 'var(--wash)' }} />} />;
}

export const ROLE_SHORT: Record<string, string> = { Carry: 'Carry', Mid: 'Mid', Offlane: 'Offlane', 'Soft Support': 'Soft sup.', 'Hard Support': 'Hard sup.' };

/** Team form: newest on the right. */
export function Form({ results, className }: { results: readonly ('W' | 'D' | 'L')[]; className?: string }) {
  const H = { W: 16, D: 11, L: 6 } as const;
  const COLOR = { W: 'var(--win)', D: '#e0a03c', L: 'var(--loss)' } as const;
  return (
    <span className={cn('inline-flex items-end gap-[3px] h-4', className)} role="img" aria-label={[...results].reverse().join(' ')}>
      {[...results].reverse().map((r, i) => <span key={i} className="w-[5px]" style={{ height: H[r], background: COLOR[r] }} />)}
    </span>
  );
}

export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn('nav-live-dot inline-block w-2 h-2 rounded-full shrink-0', className)} style={{ background: 'var(--live)' }} />;
}
export function LiveBadge({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em]', className)} style={{ color: 'var(--live)' }}><LiveDot />{children ?? t('common.live')}</span>;
}
