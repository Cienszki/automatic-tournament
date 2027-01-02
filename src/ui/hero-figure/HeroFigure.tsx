'use client';

// A hero's whole figure, standing on the page itself (NAVIGATION.md section 15). The rule: a whole hero
// never stands behind a rectangle; it comes out of the mist, then moves without a visible change from
// picture to film. The box it stands in has a position and a size of its own; the figure fills it.

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import * as ReactDOM from 'react-dom';
import { imageCopies } from '../image-copies';
import type { ImageSource } from '../resized-image';
import { filmOf } from './films';
import { HeroBody } from './HeroBody';
import { heroRenderOf, type HeroRender } from './renders';
import './hero-figure.css';

export type FigureWidth = 640 | 1080;

export interface HeroFigureProps {
  heroId: number;
  /** A close-up instead of the whole figure: its face at that point of the box, both from 0 to 1. */
  face?: readonly [x: number, y: number];
  /** With `face`: how many boxes tall the figure is. */
  zoom?: number;
  /** How far past the box's sides the figure may reach; 1 is not at all. */
  wide?: number;
  /** Where in the box its middle stands, from 0 to 1. */
  at?: number;
  /** The picture's width in pixels: 640 for a small figure. */
  width?: FigureWidth;
  /** It moves by itself, as the page's main hero. By default a large whole figure does. */
  lead?: boolean;
  /** Its feet fade away. */
  melt?: boolean;
  /** It throws a shadow. */
  shadow?: boolean;
  /** Its picture may wait until it is near the window: for figures far down a phone's page. */
  lazy?: boolean;
  /**
   * For a figure that only some devices show: their media query. They fetch its picture with the page, the
   * others never (a picture that is not lazy is fetched also where it is hidden).
   */
  only?: string;
  /** Who stands here after this one: their picture is fetched once this one's is here. */
  next?: number;
  className?: string;
  style?: CSSProperties;
}

const pictureOf = (name: string) => `https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${name}.png`;
function sourceOf(name: string, width: FigureWidth): ImageSource {
  const src = pictureOf(name);
  return { src, srcSet: imageCopies(src, [width])[0]?.split(' ')[0] };
}

function figureVars(r: HeroRender, { face, zoom = 1.5, wide = 1, at = 0.5 }: Pick<HeroFigureProps, 'face' | 'zoom' | 'wide' | 'at'>): CSSProperties {
  return {
    '--bw': r.right - r.left, '--bh': r.bottom - r.top, '--cx': (r.left + r.right) / 2, '--b': r.bottom, '--a': r.ratio, '--fx': r.faceX, '--fy': r.faceY,
    '--wide': wide, '--at': at, '--zoom': zoom, ...(face && { '--px': face[0], '--py': face[1] }),
  } as CSSProperties;
}

interface Past { id: number; name: string; vars: CSSProperties }
const LEAVING = 260;

/** The hero that stood here before, dissolving while the next one comes. */
function useLeaving(now: Past | null): Past | null {
  const latest = useRef(now);
  const last = useRef<Past | null>(null);
  const [gone, setGone] = useState<Past | null>(null);
  latest.current = now;
  const id = now?.id;
  useLayoutEffect(() => {
    const was = last.current;
    last.current = latest.current;
    if (!was || was.id === id) return;
    setGone(was);
    const timer = window.setTimeout(() => setGone(null), LEAVING);
    return () => window.clearTimeout(timer);
  }, [id]);
  return gone && gone.id !== id ? gone : null;
}

export function HeroFigure({ heroId, face, zoom, wide, at, width = 1080, lead, melt, shadow, lazy = false, only, next, className = '', style }: HeroFigureProps) {
  const host = useRef<HTMLSpanElement>(null);
  const render = heroRenderOf(heroId);
  const vars = render && figureVars(render, { face, zoom, wide, at });
  const gone = useLeaving(render && vars ? { id: heroId, name: render.name, vars } : null);
  if (!render || !vars) return null;
  const flag = (on: boolean | undefined) => (on ? '' : undefined);
  const old = gone && sourceOf(gone.name, width);
  const source = sourceOf(render.name, width);
  const main = lead ?? (width === 1080 && !face);
  if (only) ReactDOM.preload?.(source.src, { as: 'image', imageSrcSet: source.srcSet, media: only, fetchPriority: main ? 'high' : undefined });
  return (
    <span ref={host} aria-hidden className={`hf ${className}`} data-face={flag(Boolean(face))} data-melt={flag(melt)} data-shadow={flag(shadow)} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the picture that is on the screen already */}
      {old && gone && <span key={`old-${gone.id}`} className="hf-body" data-out=""><img src={old.srcSet ?? old.src} alt="" draggable={false} style={gone.vars} /></span>}
      <HeroBody key={heroId} source={source} film={filmOf(render.name)} main={main} bottom={render.bottom} vars={vars} host={host} lazy={lazy || Boolean(only)}
        onHere={next ? () => fetchFigures([next], width) : undefined} />
    </span>
  );
}

/** Fetches the pictures of heroes before they are shown, so that none arrives late. */
export function fetchFigures(heroes: readonly number[], width: FigureWidth): void {
  for (const id of heroes) {
    const render = heroRenderOf(id);
    if (!render) continue;
    const { src, srcSet } = sourceOf(render.name, width);
    new Image().src = srcSet ?? src;
  }
}
