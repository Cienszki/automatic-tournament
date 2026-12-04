'use client';

// The tournament's own marks and doors: logos, social links, sponsors, the big buttons.

import { Instagram, Trophy, Tv, Users, Youtube } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useTournament } from '@/context/TournamentContext';
import { ResizedImage, type ImageSource } from '@/ui/resized-image';
import { imageCopies, isResizable } from '@/ui/image-copies';
import { useChromeImages, usePersona, useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { Place } from '../places';
import { t } from '../text';

type Svg = React.SVGProps<SVGSVGElement>;
export const DiscordIcon = (p: Svg) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.3 18.3 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.5 9.2-.3 13.8.1 18.3a19.9 19.9 0 0 0 6 3l1.3-2.1a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.8-3.6-13.9ZM8 15.5c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z" /></svg>
);
export const TwitchIcon = (p: Svg) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" /></svg>
);
export const TikTokIcon = (p: Svg) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.88-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 1 0 5.54 6.34V8.69a8.18 8.18 0 0 0 4.77 1.52V6.75c-.34 0-.67-.02-1-.06Z" /></svg>
);
export const GoogleIcon = (p: Svg) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8.1Z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.2a11 11 0 0 0 0 9.9l3.6-2.8Z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
  </svg>
);

/** The tournament's links, the ones it has, with their icons. */
export function useSocialLinks(): { key: string; name: string; href: string; Icon: React.ComponentType<Svg> }[] {
  const { tournament: x } = useTournament();
  const all = [
    { key: 'discord', name: 'Discord', href: x?.discordUrl, Icon: DiscordIcon }, { key: 'twitch', name: 'Twitch', href: x?.twitchUrl, Icon: TwitchIcon },
    { key: 'youtube', name: 'YouTube', href: x?.youtubeUrl, Icon: Youtube as React.ComponentType<Svg> }, { key: 'instagram', name: 'Instagram', href: x?.instagramUrl, Icon: Instagram as React.ComponentType<Svg> },
    { key: 'tiktok', name: 'TikTok', href: x?.tiktokUrl, Icon: TikTokIcon },
  ];
  return all.flatMap((l) => (l.href ? [{ ...l, href: l.href }] : []));
}

export function SocialLinks({ className, size = 26 }: { className?: string; size?: number }) {
  const links = useSocialLinks();
  if (!links.length) return null;
  return (
    <div className={cn('flex items-center gap-3', className)}>
      {links.map(({ key, name, href, Icon }) => (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="p-1.5 opacity-70 hover:opacity-100 focus-visible:opacity-100 transition-opacity" style={{ color: 'var(--ink-muted)' }}>
          <Icon width={size} height={size} style={{ width: size, height: size }} />
        </a>
      ))}
    </div>
  );
}

/** The wide wordmark (inline), the round mark of the organizer, or the big logo. */
export function TournamentLogo({ kind = 'inline', className, height = 28 }: { kind?: 'inline' | 'organizer' | 'main'; className?: string; height?: number }) {
  const { tournament, theme } = useTournament();
  const images = useChromeImages();
  const [failed, setFailed] = useState(false);
  const url = kind === 'inline' ? theme.inlineLogoUrl : kind === 'organizer' ? theme.organizerLogoUrl : theme.logoUrl;
  useEffect(() => setFailed(false), [url]);
  const name = tournament?.name ?? '';
  if (!url || failed) {
    // eslint-disable-next-line @next/next/no-img-element
    if (kind === 'organizer') return <img src="/logos/pd2ih/pd2ih-logo.png" alt="PD2IH" className={cn('object-cover', className)} style={{ width: height, height }} />;
    return <span className={cn('font-logik-extended-bold uppercase leading-tight', className)} style={{ color: 'var(--ink-title)', fontSize: kind === 'main' ? 'clamp(28px, 6cqi, 72px)' : Math.max(13, height * 0.55) }}>{name}</span>;
  }
  if (kind === 'main') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} onError={() => setFailed(true)} className={cn('object-contain', className)} />;
  }
  const offered = kind === 'inline' ? images.inlineLogo : images.organizerLogo;
  return <ResizedImage source={offered?.src === url ? offered : { src: url }} alt={kind === 'inline' ? name : 'PD2IH'} onError={() => setFailed(true)} className={cn('w-auto max-w-full object-contain', className)} style={{ height }} />;
}

/** A sponsor's logo through the site's resized copies (the uploads are 2000 px originals). */
function sponsorSource(src: string): ImageSource {
  return isResizable(src) ? { src, srcSet: imageCopies(src, [256, 384, 640]).join(', ') } : { src };
}

/**
 * The sponsors' slides in turn, with the link; nothing without a sponsor. Until one logo has loaded
 * nothing shows, so a label slide ("Sponsorzy") never stands beside an empty box.
 */
export function Sponsors({ className, height = 28 }: { className?: string; height?: number }) {
  const { tournament } = useTournament();
  const s = tournament?.navbarSponsor;
  const slides = s?.enabled ? s.slides ?? [] : [];
  const images = slides.filter((x) => x.type === 'image');
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const ready = !images.length || loaded.size > 0;
  // Slides that can be shown: texts once a logo is there, and logos that have loaded.
  const shown = slides.filter((x) => (x.type === 'image' ? loaded.has(x.id) : ready));
  const firstImage = Math.max(0, shown.findIndex((x) => x.type === 'image'));
  const box = useRef<HTMLAnchorElement>(null);
  const mark = (id: string) => setLoaded((l) => (l.has(id) ? l : new Set(l).add(id)));
  // A logo already in the cache may have loaded before the page's script listened.
  useEffect(() => {
    box.current?.querySelectorAll<HTMLImageElement>('img[data-sponsor]').forEach((img) => { if (img.complete && img.naturalWidth > 0) mark(img.dataset.sponsor!); });
  }, [slides.length]);
  const [i, setI] = useState(0);
  const every = s?.intervalMs ?? 5000;
  useEffect(() => {
    if (shown.length < 2) return;
    const timer = window.setInterval(() => setI((x) => x + 1), every);
    return () => window.clearInterval(timer);
  }, [shown.length, every]);
  if (!slides.length) return null;
  const width = Math.min(s?.widthPx ?? 200, 240);
  const current = shown.length ? shown[(firstImage + i) % shown.length] : null;
  return (
    <a ref={box} href={s?.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={t('start.sponsor')} className={cn('relative inline-grid grid-rows-[100%] place-items-center overflow-hidden', className)} style={{ height, width }}>
      {slides.map((x) => {
        const on = current?.id === x.id;
        return (
          <span key={x.id} className="col-start-1 row-start-1 flex items-center justify-center w-full h-full transition-opacity duration-500" style={{ opacity: on ? 1 : 0 }} aria-hidden={!on}>
            {x.type === 'image'
              ? <ResizedImage source={sponsorSource(x.content)} sizes={`${width}px`} alt={x.altText ?? ''} data-sponsor={x.id} className="max-h-full max-w-full object-contain" onLoad={() => mark(x.id)} />
              : <span className="text-[13px] font-bold whitespace-nowrap" style={{ color: 'var(--ink)' }}>{x.content}</span>}
          </span>
        );
      })}
    </a>
  );
}

const BUTTON = 'inline-flex items-center justify-center gap-2.5 px-6 py-3 font-logik-extended-bold text-sm uppercase tracking-wider whitespace-nowrap transition-[filter,background-color] hover:brightness-110';

/** The site's filled button (chamfered, in the primary colour). */
export function PrimaryLink({ to, children, className }: { to: Place; children: React.ReactNode; className?: string }) {
  return <PlaceLink to={to} className={cn(BUTTON, 'text-white', className)} style={{ background: 'var(--accent)', clipPath: CHAMFER }}>{children}</PlaceLink>;
}
/** The same shape for an action. */
export const PrimaryButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(function PrimaryButton({ className, style, ...rest }, ref) {
  return <button ref={ref} type="button" className={cn(BUTTON, 'text-white disabled:opacity-40', className)} style={{ background: 'var(--accent)', clipPath: CHAMFER, ...style }} {...rest} />;
});
function OutLink({ href, color, children, className }: { href: string; color: string; children: React.ReactNode; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={cn(BUTTON, className)} style={{ color, border: `1px solid color-mix(in srgb, ${color} 50%, transparent)`, clipPath: CHAMFER }}>{children}</a>;
}

/** What the season asks of this visitor: sign up, my team, the live match, the next one. */
export function useCallToAction(): { to: Place; label: string; kind: 'register' | 'team' | 'live' | 'next' | 'champion' | null } {
  const season = useSeason();
  const persona = usePersona();
  if (season.registrationOpen && !persona.team) return { to: { kind: 'account', tab: 'register' }, label: t('start.register'), kind: 'register' };
  if (season.liveMatch) return { to: season.liveMatch.place, label: t('start.live'), kind: 'live' };
  if (persona.team) return { to: { kind: 'account', tab: 'matches' }, label: t('start.myTeam'), kind: 'team' };
  if (season.champion) return { to: season.champion.place, label: t('start.champion'), kind: 'champion' };
  if (season.nextMatch) return { to: season.nextMatch.place, label: t('start.next'), kind: 'next' };
  return { to: { kind: 'schedule' }, label: t('places.schedule'), kind: null };
}

/** Start's three buttons. */
export function HeroButtons({ className }: { className?: string }) {
  const { tournament } = useTournament();
  const cta = useCallToAction();
  const Icon = cta.kind === 'register' ? Users : cta.kind === 'live' ? Tv : Trophy;
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <PrimaryLink to={cta.to}><Icon className="h-4 w-4 shrink-0" aria-hidden />{cta.label}</PrimaryLink>
      {tournament?.discordUrl && <OutLink href={tournament.discordUrl} color="#5865F2"><DiscordIcon width={18} height={18} />Discord</OutLink>}
      {tournament?.trailerUrl && <OutLink href={tournament.trailerUrl} color="#e5342b"><Youtube className="h-4 w-4" aria-hidden />{t('start.trailer')}</OutLink>}
    </div>
  );
}
