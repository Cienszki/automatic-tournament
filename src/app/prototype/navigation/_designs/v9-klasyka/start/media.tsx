'use client';

// The media the styles of Start are made of: the logo without its empty margins, the clip, a still artwork, a
// picture at a side. None of it can be clicked. Sizes come from the box each stands in.

import React, { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';
import { HeroVideo } from '@/components/tournament/HeroVideo';
import { useTournament } from '@/context/TournamentContext';
import { heroRender } from '@/lib/stats-lab/heroes';
import { slotVideo } from '../../../_shared/pieces/heroLayout';
import { imageCopies, isResizable } from '@/ui/image-copies';
import { useSeason } from '../../../_shared/context';
import { CLIP_FIXTURE, heroKit, type Cropped, type HeroKit, type Side, type Still as StillArt } from '../../../_shared/fixtures/heroMedia';
import { BigText } from './BigText';

const never = () => () => {};
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

export function useKit(): HeroKit {
  const { tournament, theme } = useTournament();
  const season = useSeason();
  return heroKit(season.world.slug, tournament, theme.logoUrl);
}

/** An address of a copy `w` wide, from the site's resizer when the file is an organizer's upload or a hero's render. */
const copy = (src: string, w: number) => (isResizable(src) ? imageCopies(src, [w])[0]?.split(' ')[0] ?? src : src.startsWith('https://cdn.cloudflare') ? `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75` : src);

/** A picture without its margins, whole in its box, at the edge `at` names ("xMinYMid"…). */
export function Whole({ pic, at = 'xMidYMid', full, className }: { pic: Cropped; at?: string; /** With its margins, as the organizer placed it. */ full?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox={(full ? [0, 0, pic.w, pic.h] : pic.crop).join(' ')} preserveAspectRatio={`${at} meet`} className={cn('block w-full h-full', className)} style={{ overflow: 'visible' }}>
      <image href={copy(pic.src, 1920)} width={pic.w} height={pic.h} />
    </svg>
  );
}

/** The tournament's logo, whole, as large as its box; its name when it has none. */
export function Logo({ at, className }: { at?: string; className?: string }) {
  const kit = useKit();
  const { tournament } = useTournament();
  if (!kit.logo) return <BigText text={tournament?.name ?? ''} valign="middle" align="center" className={className} style={{ color: 'var(--ink-title)' }} />;
  return <Whole pic={kit.logo} at={at} className={className} />;
}

/** The organizer's clip (or the borrowed one), filling its box; the box fades its edges. */
export function Clip({ className, soft }: { className?: string; /** A picture on the page, all its edges running out into it. */ soft?: boolean }) {
  const { tournament } = useTournament();
  const inBrowser = useInBrowser();
  const v = slotVideo(tournament, 'full') ?? slotVideo(tournament, 'promo') ?? CLIP_FIXTURE;
  return (
    <div aria-hidden className={cn('st-clip', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {inBrowser ? <HeroVideo src={v.url} mobileSrc={'mobileUrl' in v ? v.mobileUrl : undefined} poster={v.posterUrl} crt={tournament?.heroVideoCrt !== false} fade={soft ? undefined : []} className="!absolute inset-0" /> : <img src={v.posterUrl} alt="" />}
    </div>
  );
}

const Render = ({ hero, mirror, className }: { hero: number; mirror?: boolean; className?: string }) => {
  const src = heroRender(hero);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={copy(src, 1920)} alt="" draggable={false} className={className} style={mirror ? { ['--m' as string]: -1 } : undefined} /> : null;
};

/** One still artwork that fills its box: the organizer's own pictures put together, or a hero in the theme's light.
 * `on` false: hidden, for a show of several. */
export function Still({ still, on = true, className }: { still?: StillArt; on?: boolean; className?: string }) {
  const kit = useKit();
  const { theme } = useTournament();
  const x = still ?? kit.still;
  return (
    <div aria-hidden className={cn('st-still', className)} data-art={x.hero ? 'hero' : 'own'} data-off={on ? undefined : ''}>
      {x.hero ? <><span className="st-still-light" /><Render hero={x.hero} mirror={x.mirror} className="st-still-hero" /></>
        : <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {theme.backgroundImageUrl && <img src={copy(theme.backgroundImageUrl, 1920)} alt="" className="st-still-bg" style={{ objectPosition: x.focus }} />}
          {kit.right.pic && <span className="st-still-branch"><Whole pic={kit.right.pic} at="xMaxYMin" /></span>}
        </>}
    </div>
  );
}

/** A picture that grows out of the screen's edge: whole towards the middle, cut only by the screen itself. */
export function SidePicture({ side, at, className }: { side: Side; at: 'left' | 'right'; className?: string }) {
  return (
    <div aria-hidden className={cn('st-side', className)} data-at={at} data-art={side.pic ? 'pic' : 'hero'}>
      {side.pic ? <Whole pic={side.pic} at={at === 'left' ? 'xMinYMid' : 'xMaxYMid'} full /> : side.hero ? <Render hero={side.hero} mirror={side.mirror} /> : null}
    </div>
  );
}
