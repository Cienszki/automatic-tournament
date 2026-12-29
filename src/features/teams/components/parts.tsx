// The small pieces the team page and the player's panel share: headings, pictures with what stands in
// for a missing one, roles, and links inside Drużyny.
'use client';

import { Eye, HandHelping, Shield, Sparkles, Swords, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { forwardRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { useFrame } from '@/features/site/frame';
import type { Place } from '@/features/site';
import { teamLogoSource } from '@/ui/image-copies';
import { ResizedImage } from '@/ui/resized-image';
import type { HeroFaces } from '../domain/heroes';
import type { TeamFit } from '../domain/band';
import type { Position } from '../domain/season';
import type { TeamHeader } from '../domain/directory';
import { lettersOf, shortName } from '../domain/stripes';
import { vars } from './teams-context';

/** A column's heading: its name over a hairline in the team's colour, and what belongs at its end. */
export function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="tm-label">
      <h2 className="font-logik-extended-bold">{children}</h2>
      {right}
    </div>
  );
}

/**
 * A link to a place of Drużyny. Its page is fetched when the pointer or the focus reaches it, not when
 * it comes into view: a page has dozens of these. `replace`: from player to player there is one step back.
 */
type PlaceLinkProps = { to: Place; replace?: boolean } & Omit<ComponentPropsWithoutRef<typeof Link>, 'href' | 'replace'>;
export const PlaceLink = forwardRef<HTMLAnchorElement, PlaceLinkProps>(function PlaceLink({ to, replace, children, ...rest }, ref) {
  const { href } = useFrame();
  const router = useRouter();
  const address = href(to);
  const fetchPage = () => router.prefetch(address);
  return (
    <Link ref={ref} href={address} prefetch={false} scroll={false} replace={replace} data-site-replace={replace ? '' : undefined} onPointerEnter={fetchPage} onFocus={fetchPage} {...rest}>
      {children}
    </Link>
  );
});

/** A match's address. WP-09c gives matches readable names; until its branch is merged the id is the name. */
export const matchPlace = (match: { id: string }): Place => ({ kind: 'match', id: match.id });

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).join('').slice(0, 2).toUpperCase();

/** A picture, or what stands in its place when there is none or it does not load. */
export function Picture({ src, alt = '', fallback, ...rest }: { src: string | null; alt?: string; fallback: ReactNode } & Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'alt'>) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- small pictures of Valve's and Steam's servers, already of the right size
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(src)} {...rest} />;
}

/** `size` as a CSS length, so that a row can set it. */
export function Avatar({ name, src, className = '' }: { name: string; src: string | null; className?: string }) {
  return <Picture src={src} className={`tm-avatar ${className}`} fallback={<span aria-hidden className={`tm-avatar tm-avatar-none ${className}`}>{initials(name)}</span>} />;
}

/** A team's logo in a square box of `--crest`; without one, its letters as large as they fit. */
export function Crest({ team, className = '' }: { team: (Pick<TeamHeader, 'name' | 'tag' | 'logo'> & { fit?: TeamFit }) | undefined; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!team?.logo || failed === team.logo) {
    const letters = team ? lettersOf(shortName(team.name, team.tag)) : '?';
    return <span aria-hidden className={`tm-crest tm-crest-none ${className}`} style={vars({ '--em': team?.fit?.lettersText ?? letters.length })}>{letters}</span>;
  }
  return <ResizedImage source={teamLogoSource(team.logo)} alt="" loading="lazy" decoding="async" onError={() => setFailed(team.logo)} className={`tm-crest ${className}`} />;
}

/** A hero's portrait in 16:9 (`--hero` wide), with its name in a note; `icon`: where to use the small picture instead. */
export function Hero({ id, faces, note, icon, className = '', style }: { id: number; faces: HeroFaces; note?: string | null; icon?: string; className?: string; style?: CSSProperties }) {
  const face = faces[id];
  const own = { className: `tm-hero ${className}`, style, 'data-tip-title': note === null ? undefined : face?.name, 'data-tip': note ?? undefined };
  const blank = <span aria-hidden {...own} />;
  if (!face?.img) return blank;
  const picture = <Picture src={face.img} alt={face.name} fallback={blank} {...own} />;
  return icon && face.icon ? <picture className="tm-picture"><source media={icon} srcSet={face.icon} />{picture}</picture> : picture;
}

export const ROLE_NAMES: Record<Position, string> = { carry: 'Carry', mid: 'Mid', offlane: 'Offlane', soft_support: 'Soft Support', hard_support: 'Hard Support' };
const ROLE_ICONS: Record<Position, LucideIcon> = { carry: Swords, mid: Sparkles, offlane: Shield, soft_support: HandHelping, hard_support: Eye };

/** `named`: the role's name stands beside it. */
export function RoleIcon({ role, named }: { role: Position | null; named?: boolean }) {
  if (!role) return named ? null : <span className="tm-role" />;
  const Icon = ROLE_ICONS[role];
  return <span className="tm-role" data-tip-title={named ? undefined : ROLE_NAMES[role]}><Icon aria-hidden />{!named && <span className="sr-only">{ROLE_NAMES[role]}</span>}</span>;
}

/** A piece of text as large as its box allows, from `max` down to `min` px; `em`: the narrowest box it fits, in ems. */
export function Fit({ text, em, max, min, className = '' }: { text: string; em: number | undefined; max: string; min: string; className?: string }) {
  return <span className="tm-fit"><span className={`tm-fit-text ${className}`} style={vars({ '--em': em ?? text.length * 0.7, '--max': max, '--min': min })}>{text}</span></span>;
}

export const percent = (share: number) => `${Math.round(share * 100)}%`;
export const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;
