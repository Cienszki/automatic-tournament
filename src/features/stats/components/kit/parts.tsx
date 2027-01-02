'use client';

// The small pieces every page of Statystyki is made of: text as large as its box allows, faces, crests and
// heroes, links to what they stand for, one switch made of words, and one kind of number.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import type { Place } from '@/features/site';
import { useFrame } from '@/features/site/frame';
import { heroRenderOf, HeroFigure } from '@/ui/hero-figure';
import { TeamLogo } from '@/ui/TeamLogo';
import type { StatsClub, StatsPerson } from '../../domain/views/directory';
import { mist } from '../mist';
import { useStats, vars } from '../stats-context';

const css = (size: number | string) => (typeof size === 'number' ? `${size}px` : size);

interface FitProps { text: string; /** Pixels, or a length of the style sheet. */ max: number | string; min?: number; lines?: 1 | 2; font?: 'heading' | 'text'; className?: string; style?: CSSProperties }

/** A name or a number as large as its box allows, never cut: the style sheet's own sum, right at the first paint. */
export function Fit({ text, max, min = 9, lines = 1, font = 'heading', className = '', style }: FitProps) {
  const { one, two } = useStats().widths(text, font);
  const em = lines === 2 ? two : one;
  return (
    <span className="stat-fit">
      <span className={`stat-fit-text ${font === 'heading' ? 'font-logik-extended-bold' : ''} ${className}`} data-lines={lines === 2 ? 2 : undefined}
        style={{ ...vars({ '--em': em.toFixed(2), '--max': css(max), '--min': css(min) }), ...style }}>{text}</span>
    </span>
  );
}

// -- Links -------------------------------------------------------------------------------------------

type ToProps = { to: Place | null | undefined; children: ReactNode } & Omit<ComponentPropsWithoutRef<'a'>, 'href'>;
/** A link when there is somewhere to go. Its page is fetched when the pointer or the focus reaches it. */
export function To({ to, children, className = '', ...rest }: ToProps) {
  const { href } = useFrame();
  const router = useRouter();
  if (!to) return <span className={className} style={rest.style}>{children}</span>;
  const address = href(to);
  const fetchPage = () => router.prefetch(address);
  return <Link href={address} prefetch={false} scroll={false} onPointerEnter={fetchPage} onFocus={fetchPage} className={`stat-to ${className}`} {...rest}>{children}</Link>;
}

/** Where a player, a team or a match named by a page's data lives. */
export function usePlaces() {
  const { person, club } = useStats();
  return {
    player: (id: string | null | undefined): Place | null => {
      const p = person(id);
      const team = club(p?.team);
      return p?.slug && team?.slug ? { kind: 'player', team: team.slug, id: p.slug } : null;
    },
    team: (id: string | null | undefined): Place | null => { const slug = club(id)?.slug; return slug ? { kind: 'team', id: slug } : null; },
    match: (slug: string | null | undefined): Place | null => (slug ? { kind: 'match', id: slug } : null),
    page: (id: string): Place => ({ kind: 'stats-page', id }),
  };
}

// -- Faces, crests, heroes ---------------------------------------------------------------------------

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).join('').slice(0, 2).toUpperCase();

/** A picture, or what stands in its place when there is none or it does not load. */
function Picture({ src, alt = '', fallback, ...rest }: { src: string | null; alt?: string; fallback: ReactNode } & Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'alt'>) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- small pictures of Valve's and Steam's servers, already of the right size
  return <img src={src} alt={alt} draggable={false} loading="lazy" decoding="async" onError={() => setFailed(src)} {...rest} />;
}

/** Steam keeps every picture in three sizes. */
const largeAvatar = (src: string) => src.replace(/_medium(\.\w+)$/, '_full$1');

export function Face({ person, size, ring, large, className = '' }: { person: Pick<StatsPerson, 'name' | 'avatar'> | undefined; size: number | string; ring?: string; large?: boolean; className?: string }) {
  const own = { className: `stat-face ${className}`, style: vars({ '--size': css(size), '--ring': ring }), 'data-ring': ring ? '' : undefined };
  const src = person?.avatar ? (large || (typeof size === 'number' && size > 56) ? largeAvatar(person.avatar) : person.avatar) : null;
  return <Picture src={src} {...own} fallback={<span aria-hidden {...own}>{person ? initials(person.name) : ''}</span>} />;
}

export function Crest({ club, size, className = '' }: { club: Pick<StatsClub, 'name' | 'tag' | 'logo'> | undefined; size: number | string; className?: string }) {
  return <span className={`stat-crest ${className}`} style={vars({ '--size': css(size) })}><TeamLogo team={club && { name: club.name, tag: club.tag, logoUrl: club.logo }} /></span>;
}

const CDN = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes';
export function HeroIcon({ hero, size, className = '' }: { hero: number; size: number | string; className?: string }) {
  const own = { className: `stat-hero-icon ${className}`, style: vars({ '--size': css(size) }) };
  const name = heroRenderOf(hero)?.name;
  return <Picture src={name ? `${CDN}/icons/${name}.png` : null} alt={useStats().hero(hero)} {...own} fallback={<span aria-hidden {...own} />} />;
}
/** A hero's portrait, 16 by 9; `width`: a length of the style sheet. */
export function HeroWide({ hero, width = '100%', className = '', style }: { hero: number; width?: number | string; className?: string; style?: CSSProperties }) {
  const own = { className: `stat-hero-wide ${className}`, style: { ...vars({ '--size': css(width) }), ...style } };
  const name = heroRenderOf(hero)?.name;
  return <Picture src={name ? `${CDN}/${name}.png` : null} alt={useStats().hero(hero)} {...own} fallback={<span aria-hidden {...own} />} />;
}

interface StandProps { hero: number; h: number | string; w?: number | string; wide?: number; /** Its turn among those that come together. */ i?: number; melt?: boolean; /** The page's main hero: sharper, and it moves by itself. */ big?: boolean; lazy?: boolean; /** Who stands here next. */ next?: number; className?: string; style?: CSSProperties }
/** A whole hero on the page, on its own shadow. */
export function Stand({ hero, h, w = '100%', wide = 1.1, i = 0, melt, big, lazy, next, className = '', style }: StandProps) {
  return (
    <span className={`stat-stand ${className}`} style={{ ...vars({ '--i': i }), width: css(w), height: css(h), ...style }}>
      {!melt && <span className="stat-floor" />}
      {hero > 0 && <HeroFigure heroId={hero} width={big ? 1080 : 640} wide={wide} shadow melt={melt} lazy={lazy} next={next} />}
    </span>
  );
}

// -- Words and numbers -------------------------------------------------------------------------------

export function H({ children, className = '' }: { children: ReactNode; className?: string }) { return <h2 className={`stat-h ${className}`}>{children}</h2>; }
export const Muted = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`stat-muted ${className}`}>{children}</span>;

/** One switch for every page: words, the chosen one underlined. */
export function Words<T extends string>({ items, on, pick, className = '', label }: { items: readonly (readonly [T, string])[]; on: T; pick: (value: T) => void; className?: string; label?: string }) {
  return (
    <div role="group" aria-label={label} data-keep="" className={`stat-words ${className}`}>
      {items.map(([value, text]) => <button key={value} type="button" aria-pressed={value === on} onClick={() => { if (value !== on) mist(() => pick(value)); }}>{text}</button>)}
    </div>
  );
}

export function Num({ v, label, max = 26, className = '' }: { v: ReactNode; label: string; max?: number | string; className?: string }) {
  return <span className={`stat-num ${className}`} style={vars({ '--max': css(max) })}><b className="font-logik-extended-bold">{v}</b><span>{label}</span></span>;
}

/** Two shares of one line: the left in the accent, the right in the second colour. */
export function Versus({ a, h = 5, left = 'var(--mark)', right = 'var(--b)' }: { a: number; h?: number; left?: string; right?: string }) {
  return <span aria-hidden className="stat-versus" style={{ height: h }}><i style={{ width: `${a * 100}%`, background: left }} /><i style={{ background: right }} /></span>;
}

export const percent = (v: number) => `${Math.round(v * 100)}%`;
