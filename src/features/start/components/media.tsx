'use client';

// The media the first screens are made of: the logo without its empty margins, the clip, a still artwork, a
// picture at a side. None of it can be clicked. Sizes come from the box each stands in.

import { useSyncExternalStore, type CSSProperties } from 'react';
import { HeroVideo } from '@/components/tournament/HeroVideo';
import type { PictureFrame } from '@/platform/db/schema/json';
import { heroRenderOf } from '@/ui/hero-figure';
import { imageCopies, isResizable } from '@/ui/image-copies';
import { ResizedImage, type ImageSource } from '@/ui/resized-image';
import type { HeroArt, SideArt, StartHero, Still as StillArt } from '../domain/hero';
import { vars } from './parts';

const WIDTHS = [640, 1080, 1920, 3840];
const large = (src: string): ImageSource => (isResizable(src) ? { src, srcSet: imageCopies(src, WIDTHS).join(', ') } : { src });

/** The middle of an edge, the middle of the box, or a corner at the right. */
type At = 'left' | 'center' | 'right' | 'right-top' | 'right-bottom';
const POSITION: Record<At, string> = { left: '0% 50%', center: '50% 50%', right: '100% 50%', 'right-top': '100% 0%', 'right-bottom': '100% 100%' };

/** A picture whole in its box, as large as it fits, without its empty margins where they are known. */
function Whole({ src, frame, at, sizes, priority }: { src: string; frame: PictureFrame | null; at: At; sizes: string; priority?: boolean }) {
  const common = { source: large(src), alt: '', sizes, draggable: false, decoding: 'async', fetchPriority: priority ? 'high' : undefined } as const;
  if (!frame) return <ResizedImage {...common} className="first-whole" style={{ objectPosition: POSITION[at] }} />;
  const [w, h] = [frame.x[1] - frame.x[0], frame.y[1] - frame.y[0]];
  const place: CSSProperties = { width: `${100 / w}%`, height: `${100 / h}%`, left: `${(-100 * frame.x[0]) / w}%`, top: `${(-100 * frame.y[0]) / h}%` };
  return <span className="first-crop" data-at={at} style={vars({ '--ratio': ((frame.ratio * w) / h).toFixed(4) })}><span><ResizedImage {...common} style={place} /></span></span>;
}

/** The tournament's logo, whole, as large as its box; its name when it has none. */
export function Logo({ hero, at, small }: { hero: StartHero; at: At; small?: boolean }) {
  if (!hero.logo) return <span className="first-name font-logik-extended-bold" data-at={at} style={vars({ '--w1': hero.name.one, '--w2': hero.name.two })}><span>{hero.name.text}</span></span>;
  return <Whole {...hero.logo} at={at} sizes={small ? '460px' : '(min-width: 1024px) 60vw, 100vw'} priority={!small} />;
}

const never = () => () => {};
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

/**
 * The organizer's clip, or the picture they have instead, filling its box. The server draws the clip's still
 * picture; only the browser knows whether this device may play it. `soft`: a picture on the page itself, its
 * edges running out into it.
 */
export function Clip({ hero, soft }: { hero: StartHero; soft?: boolean }) {
  const inBrowser = useInBrowser();
  const { clip, picture, crt } = hero;
  const still = clip?.posterUrl ?? picture;
  const box = soft ? 'hero-video hero-video--all-edges' : 'hero-video';
  return (
    <div aria-hidden className="first-clip">
      {clip && inBrowser ? <HeroVideo src={clip.url} mobileSrc={clip.mobileUrl ?? undefined} poster={clip.posterUrl ?? undefined} fallbackImage={picture ?? undefined} crt={crt} fade={soft ? undefined : []} className="!absolute inset-0" />
        : (
          <div className={`${box} !absolute inset-0`} style={soft ? undefined : vars({ '--hero-fade-left': '0%', '--hero-fade-right': '0%', '--hero-fade-top': '0%', '--hero-fade-bottom': '0%' })}>
            {still && <ResizedImage source={large(still)} sizes="(min-width: 1024px) 55vw, 100vw" alt="" draggable={false} fetchPriority="high" />}
            {clip && crt && <div className="hero-video__crt" />}
          </div>
        )}
    </div>
  );
}

const renderAddress = (name: string) => `https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${name}.png`;

function Render({ hero, className }: { hero: HeroArt; className?: string }) {
  const render = heroRenderOf(hero.id);
  if (!render) return null;
  const src = renderAddress(render.name);
  return <ResizedImage source={{ src, srcSet: imageCopies(src, [640, 1080, 1920]).join(', ') }} sizes="(min-width: 1024px) 60vw, 100vw" alt="" draggable={false} decoding="async" className={className} style={hero.mirror ? vars({ '--m': -1 }) : undefined} />;
}

/** One still artwork that fills its box: the page's own pictures put together, or a hero in the theme's light. `on` false: hidden, for a show of several. */
export function Still({ hero, still, on = true }: { hero: StartHero; still: StillArt; on?: boolean }) {
  return (
    <div aria-hidden className="first-still" data-art={still.kind} data-off={on ? undefined : ''}>
      {still.kind === 'hero' ? <><span className="first-still-light" /><Render hero={still.hero} className="first-still-hero" /></>
        : (
          <>
            {hero.background && <ResizedImage source={large(hero.background)} sizes="100vw" alt="" className="first-still-bg" />}
            {hero.right.kind === 'picture' && <span className="first-still-branch"><Whole src={hero.right.src} frame={null} at="right-top" sizes="80vw" /></span>}
          </>
        )}
    </div>
  );
}

/** A picture that grows out of the screen's edge: whole towards the middle, cut only by the screen itself. */
export function SidePicture({ side, at }: { side: SideArt; at: 'left' | 'right' }) {
  return (
    <div aria-hidden className="first-side" data-at={at} data-art={side.kind === 'picture' ? 'pic' : 'hero'}>
      {side.kind === 'picture' ? <Whole src={side.src} frame={null} at={at} sizes="50vw" priority /> : <Render hero={side.hero} />}
    </div>
  );
}
