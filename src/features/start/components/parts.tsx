'use client';

// The small pieces of Start: a link to a place, a part that is one big link, crests, faces, and names as
// large as their room lets them be (sized by the style sheet from widths the server measured).

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import type { Place } from '@/features/site';
import { useFrame } from '@/features/site/frame';
import { imageCopies, isResizable } from '@/ui/image-copies';
import { ResizedImage } from '@/ui/resized-image';
import { roleIcon } from '@/ui/role-icons';
import { TeamLogo } from '@/ui/TeamLogo';
import type { Face, StartTeam } from '../domain/teams';
import './area.css';

export const vars = (values: Record<`--${string}`, string | number>): CSSProperties => values as CSSProperties;

/** The page behind a link is asked for when the pointer or the focus reaches it, not when it comes into view. */
export function PlaceLink({ to, children, ...rest }: { to: Place } & Omit<ComponentPropsWithoutRef<typeof Link>, 'href'>) {
  const { href } = useFrame();
  const router = useRouter();
  const address = href(to);
  const ask = () => router.prefetch(address);
  return <Link href={address} prefetch={false} scroll={to.kind === 'match' ? false : undefined} onPointerEnter={ask} onFocus={ask} {...rest}>{children}</Link>;
}

/**
 * A part of Start that opens its place wherever it is clicked. What has a door of its own inside (a match, a
 * button) carries `band-door` and stands above that link.
 */
export function Area({ to, label, children, className = '' }: { to: Place; label: string; children: ReactNode; className?: string }) {
  return (
    <section className={`band-area ${className}`} aria-label={label}>
      <PlaceLink to={to} className="band-area-link" aria-label={label} />
      <div className="band-area-in">{children}</div>
    </section>
  );
}

export const Play = ({ to, children }: { to: Place; children: ReactNode }) => (
  <PlaceLink to={to} className="band-door band-play font-logik-extended-bold" style={{ clipPath: CHAMFER_CLIP }}>{children}</PlaceLink>
);

/** A crest in a square of `size` px, or as large as the style sheet says; one drawn large has a sharper copy. */
export function Crest({ team, size, className = '' }: { team: StartTeam | null; size?: number; className?: string }) {
  const [missing, setMissing] = useState<string | null>(null);
  const large = size !== undefined && size > 128 && team?.logo && missing !== team.logo && isResizable(team.logo) ? team.logo : null;
  return (
    <span aria-hidden className={`start-crest ${className}`} style={size ? { width: size, height: size } : undefined}>
      {large ? <ResizedImage source={{ src: large, srcSet: imageCopies(large, [640])[0]?.split(' ')[0] }} alt="" decoding="async" draggable={false} onError={() => setMissing(large)} className="h-full w-full object-contain" />
        : <TeamLogo team={team && { name: team.name, tag: team.tag, logoUrl: team.logo }} em={team?.fit.lettersText} />}
    </span>
  );
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).join('').slice(0, 2).toUpperCase();
/** Steam keeps every avatar in three sizes; the address of the small one is what the profile gives. */
const fullAvatar = (url: string) => url.replace(/([0-9a-f]{40})(?:_medium)?\.jpg$/i, '$1_full.jpg');

export function Avatar({ player, size }: { player: Pick<Face, 'name' | 'avatar'>; size: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, '--size': `${size}px` } as CSSProperties;
  if (!player.avatar || failed) return <span aria-hidden className="start-avatar" style={style}>{initials(player.name)}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- small pictures of Steam's servers, already of the right size
  return <img src={fullAvatar(player.avatar)} alt="" loading="lazy" decoding="async" draggable={false} className="start-avatar" style={style} onError={() => setFailed(true)} />;
}

/** One line as large as its room allows, at most `max` px; `em`: its width in ems. */
export function Line({ text, em, max, className = '' }: { text: string; em: number; max: number; className?: string }) {
  return <span className={`start-line ${className}`}><span style={vars({ '--em': em, '--max': `${max}px` })}>{text}</span></span>;
}

/** A name on one line, or on two when one would make it too small; never broken inside a word. */
export function Name({ text, one, two, max, className = '' }: { text: string; one: number; two: number; max: number; className?: string }) {
  return <span className={`start-name ${className}`}><span style={vars({ '--w1': one, '--w2': two, '--max': `${max}px` })}>{text}</span></span>;
}

const ROLE_NAMES: Record<string, string> = { carry: 'Carry', mid: 'Mid', offlane: 'Offlane', soft_support: 'Soft Support', hard_support: 'Hard Support' };

export function Role({ role, className }: { role: string | null; className?: string }) {
  const Icon = roleIcon(role);
  return Icon && role ? <><Icon aria-hidden className={className} /><span className="sr-only">{ROLE_NAMES[role]}</span></> : null;
}
