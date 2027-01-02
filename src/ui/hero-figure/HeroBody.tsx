'use client';

// One hero in its box. Its shadow, the picture and the film enter together ("Mgła"): the figure waits for
// its picture, then gathers out of its own blurred copy. Where the page's script is late or never comes,
// the style sheet brings it in by itself (`data-in="early"` keeps that entrance going).

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { ResizedImage, type ImageSource } from '../resized-image';
import { canPlayFilms } from './films';
import { playFilm } from './play-film';
import { drawShadow, drawSoftCopy } from './soft-copy';
import { useMoving } from './use-moving';

/** How long an entrance may wait for the main hero's film, so that the hero already moves while it comes. */
const HOLD = 450;
/** The same before it is known that the film will play. */
const HOLD_UNKNOWN = 80;

interface Props { source: ImageSource; film: string | null; main: boolean; bottom: number; vars: CSSProperties; host: RefObject<HTMLElement | null>; lazy: boolean; /** Its picture is here. */ onHere?: () => void }

/** The hero comes when its picture is here; the main one waits a moment longer for its film. */
function useEntrance(ready: boolean, moving: boolean, mayMove: boolean): [entered: boolean, isFresh: () => boolean, enter: () => void] {
  const [entered, setEntered] = useState(false);
  const inside = useRef(false);
  const enter = useCallback(() => { inside.current = true; setEntered(true); }, []);
  useEffect(() => {
    if (!ready || entered) return;
    const wait = mayMove && canPlayFilms() ? (moving ? HOLD : HOLD_UNKNOWN) : 0;
    const timer = window.setTimeout(enter, wait);
    return () => window.clearTimeout(timer);
  }, [ready, entered, moving, mayMove, enter]);
  return [entered, useCallback(() => !inside.current, []), enter];
}

export function HeroBody({ source, film, main, bottom, vars, host, lazy, onHere }: Props) {
  const body = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [idle, setIdle] = useState(true);
  const [awake, setAwake] = useState(false);
  const [early, setEarly] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const moving = useMoving(host, main, film);
  const [entered, isFresh, enter] = useEntrance(ready, moving, main && film !== null);
  const picture = () => body.current?.querySelector('img') ?? null;

  // A picture that was here before the page's script raised no event, and may be on the screen already.
  useLayoutEffect(() => {
    const img = picture();
    if (img?.naturalWidth && body.current && Number(getComputedStyle(body.current).opacity) > 0) { setEarly(true); enter(); }
    if (img?.complete && img.naturalWidth) setReady(true);
    setAwake(true);
  }, [enter]);
  useLayoutEffect(() => {
    const img = picture();
    if (!ready || !img?.naturalWidth) return;
    if (shadow.current?.offsetWidth) drawShadow(shadow.current, img, img.naturalWidth, img.naturalHeight);
    if (ghost.current?.offsetWidth) drawSoftCopy(ghost.current, img, img.naturalWidth, img.naturalHeight, 4);
  }, [ready]);
  const here = useRef(onHere);
  useEffect(() => { here.current = onHere; });
  useEffect(() => { if (ready) here.current?.(); }, [ready]);
  // The film starts with the picture; one that is still leaving is let go first.
  useEffect(() => {
    const img = picture();
    if (!film || !ready || !moving || !idle || !canvas.current || !img?.naturalWidth || !host.current) return;
    setIdle(false);
    stop.current = playFilm({
      film, bottom, img, isFresh, figure: host.current, canvas: canvas.current, shadow: shadow.current?.offsetWidth ? shadow.current : null,
      onFirstFrame: enter, onOver: () => { stop.current = null; setIdle(true); },
    });
  }, [ready, moving, idle, film, enter, isFresh, host, bottom]);
  useEffect(() => { if (!moving) stop.current?.(); }, [moving, idle]);
  useEffect(() => () => stop.current?.(), []);

  const come = entered ? (early ? 'early' : '') : undefined;
  return (
    <>
      <canvas ref={ghost} className="hf-soft hf-ghost" style={vars} data-in={early ? undefined : come} />
      <span ref={body} className="hf-body" data-in={come} data-awake={awake ? '' : undefined}>
        <canvas ref={shadow} className="hf-soft hf-shadow" style={vars} />
        <ResizedImage source={source} draggable={false} decoding="async" loading={lazy ? 'lazy' : undefined} fetchPriority={main ? 'high' : undefined} style={vars} onLoad={() => setReady(true)} onError={() => setReady(true)} />
        <canvas ref={canvas} className="hf-film" style={vars} />
      </span>
    </>
  );
}
