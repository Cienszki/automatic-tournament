'use client';

// Start's hero: the tournament's video, images or logo, as its layout says. Fills its box.

import React, { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';
import { HeroVideo, type HeroVideoEdge } from '@/components/tournament/HeroVideo';
import { useTournament } from '@/context/TournamentContext';
import { resolveHeroLayout, slotVideo } from '@/lib/hero-video';
import { TournamentLogo } from './links';

/* eslint-disable @next/next/no-img-element -- an organizer's own files, shown at the size they come in */

const never = () => () => {};
/** False on the server and while hydrating: a video chooses its file by the browser. */
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

export interface HeroMediaProps {
  className?: string;
  /** Only the picture or video, without the logo over or beside it. */
  mediaOnly?: boolean;
  /** `center`: a logo and a promo beside it meet in the middle instead of standing at the two edges. */
  align?: 'edges' | 'center';
}

export function HeroMedia({ className, mediaOnly, align = 'edges' }: HeroMediaProps) {
  const { tournament } = useTournament();
  const layout = resolveHeroLayout(tournament);
  const crt = tournament?.heroVideoCrt !== false;
  const inBrowser = useInBrowser();
  const promo = tournament?.promotionalImageUrl;
  const video = (slot: 'logo' | 'promo' | 'left' | 'right' | 'full', image: string | undefined, cls: string, fade?: readonly HeroVideoEdge[]) => {
    const v = slotVideo(tournament, slot);
    if (!v) return null;
    const poster = v.posterUrl || image;
    if (!inBrowser) return <div className={cn('hero-video', !fade && 'hero-video--all-edges', cls)}>{poster && <img src={poster} alt="" />}</div>;
    return <HeroVideo src={v.url} mobileSrc={v.mobileUrl} poster={poster} fallbackImage={image} crt={crt} fade={fade} className={cls} />;
  };
  const logo = <TournamentLogo kind="main" className="max-h-full max-w-full" />;

  if (layout === 'video') {
    return (
      <div className={cn('relative w-full min-h-0 overflow-hidden max-lg:aspect-[4/3] max-lg:max-h-[440px] lg:h-full', className)}>
        {video('full', undefined, 'absolute inset-0')}
        {!mediaOnly && <div className="absolute inset-0 grid place-items-center p-[6%]">{logo}</div>}
      </div>
    );
  }
  if (layout === 'three-images') {
    const half = (side: 'left' | 'right', url: string | undefined) => (
      <div className={cn('absolute top-0 h-full w-1/2 overflow-hidden', side === 'left' ? 'left-0' : 'right-0')}>
        {video(side, url, 'h-full w-full', [side, 'top', 'bottom']) ?? (url ? <img src={url} alt="" className={cn('h-full w-full object-cover', side === 'left' ? 'object-right' : 'object-left')} /> : null)}
      </div>
    );
    return (
      <div className={cn('relative w-full min-h-0 overflow-hidden max-lg:aspect-[4/3] max-lg:max-h-[440px] lg:h-full', className)}>
        {half('left', tournament?.heroLeftImageUrl)}
        {half('right', tournament?.heroRightImageUrl)}
        {!mediaOnly && <div className="absolute inset-0 grid place-items-center p-[4%]"><div className="h-full w-full max-w-[86cqi] lg:max-w-[min(48cqi,820px)] grid place-items-center">{video('logo', undefined, 'aspect-video w-full') ?? logo}</div></div>}
      </div>
    );
  }
  const promoMedia = video('promo', promo, 'aspect-video w-full') ?? (promo ? <img src={promo} alt="" className="max-h-full max-w-full object-contain" /> : null);
  if (mediaOnly) return <div className={cn('h-full w-full min-h-0 grid place-items-center', className)}>{promoMedia ?? logo}</div>;
  return (
    <div className={cn('lg:h-full w-full min-h-0 flex flex-col md:flex-row items-center justify-center gap-6 lg:gap-12', className)}>
      <div className={cn('min-h-0 min-w-0 w-full md:flex-1 md:basis-0 lg:h-full max-lg:[&_img]:max-h-[250px] grid place-items-center', promoMedia && (align === 'center' ? 'md:justify-items-end' : 'md:justify-items-start'))}>
        {video('logo', undefined, 'aspect-video w-full') ?? logo}
      </div>
      {promoMedia && <div className={cn('min-w-0 w-full md:flex-1 md:basis-0 grid place-items-center max-h-full', align === 'center' ? 'md:justify-items-start' : 'md:justify-items-end')}>{promoMedia}</div>}
    </div>
  );
}
