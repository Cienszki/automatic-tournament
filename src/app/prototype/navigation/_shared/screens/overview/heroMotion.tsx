'use client';

// How a hero's figure comes onto a page and whether it moves (WP-98, the owner's second look).
//   - "Wejście bohatera" (html[data-hero-in], overview.css): a figure waits for its picture, then comes
//     out of the mist, steps out of its shadow, or teleports in. 1 is how it was.
//   - "Ruch bohaterów": Valve's own loop of the same figure, drawn exactly over the picture. The page's
//     main hero moves, any other only under the pointer. Never on a phone, never with reduced motion.
// The loops: small copies in public/prototype-heroes (made on this machine, not in git), else Valve's
// originals (1 to 20 MB each), so another computer still shows them.

import React, { useEffect, useRef, useState } from 'react';
import { useVariant } from '../../picker';

export const ENTRANCES = ['Obecne', 'Mgła', 'Z cienia', 'Teleport'] as const;
export const MOVES = ['Stoją', 'Główny i pod kursorem', 'Tylko pod kursorem'] as const;
const listeners = new Set<() => void>();
let moves = 2;

/** The two rows of the picker. Drawn once, in the frame. */
export function HeroMotionPicker() {
  const entrance = useVariant('hero-in', 'Wejście bohatera', ENTRANCES, 2);
  const move = useVariant('hero-move', 'Ruch bohaterów', MOVES, 2);
  React.useLayoutEffect(() => { document.documentElement.dataset.heroIn = String(entrance); }, [entrance]);
  useEffect(() => { moves = move; listeners.forEach((f) => f()); }, [move]);
  return null;
}

/** Loops on another canvas than our picture (compared 2026-12-31): these two stand still. */
const STILL = new Set<string>(['jakiro', 'primal_beast']);
const VALVE = 'https://cdn.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders';

/** Safari draws a WebM's transparent background black (the real build would give it Valve's HEVC file). */
const able = () => {
  const ua = navigator.userAgent;
  return !/iPhone|iPad|iPod/.test(ua) && !(/Safari/.test(ua) && !/Chrome|Chromium|Android/.test(ua))
    && window.matchMedia('(min-width: 1024px) and (hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// The main figures now on the page: one or two move by themselves; of more, only the first.
const mains: object[] = [];
const isChosen = (me: object) => { const i = mains.indexOf(me); return i === 0 || (i === 1 && mains.length === 2); };
const changed = () => listeners.forEach((f) => f());

/** Whether this figure should be moving now. */
function useMoving(host: React.RefObject<HTMLElement>, main: boolean, name: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el || STILL.has(name) || !able()) return;
    const me = {};
    let seen = false;
    let hover = false;
    const decide = () => setOn(moves !== 1 && seen && (hover || (moves === 2 && main && isChosen(me))));
    if (main) mains.push(me);
    listeners.add(decide);
    changed();
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; decide(); }, { threshold: 0.3 });
    io.observe(el);
    // The pointer on the card or link a hero stands in moves it, unless a whole crowd stands there.
    const link = el.closest<HTMLElement>('a, button');
    const over = link && link.querySelectorAll('.ov-fig').length <= 2 ? link : el.parentElement;
    const enter = () => { hover = true; decide(); };
    const leave = () => { hover = false; decide(); };
    over?.addEventListener('pointerenter', enter);
    over?.addEventListener('pointerleave', leave);
    return () => {
      if (main) mains.splice(mains.indexOf(me), 1);
      listeners.delete(decide);
      changed();
      io.disconnect();
      over?.removeEventListener('pointerenter', enter);
      over?.removeEventListener('pointerleave', leave);
    };
  }, [host, main, name]);
  return on;
}

/** One hero in its box: the picture, and over it the loop once it is loaded and wanted. */
export function HeroBody({ src, name, main, vars, host }: { src: string; name: string; main: boolean; vars: React.CSSProperties; host: React.RefObject<HTMLElement> }) {
  const img = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [settled, setSettled] = useState(false);
  const [shown, setShown] = useState(false);
  const moving = useMoving(host, main, name);
  React.useLayoutEffect(() => { if (img.current?.complete) setReady(true); }, []);
  // The loop is asked for only after the entrance, so it never competes with the page's own pictures.
  useEffect(() => { if (!ready) return; const timer = window.setTimeout(() => setSettled(true), 700); return () => window.clearTimeout(timer); }, [ready]);
  const [asked, setAsked] = useState(false);
  useEffect(() => { if (moving && settled) { const timer = window.setTimeout(() => setAsked(true), 120); return () => window.clearTimeout(timer); } }, [moving, settled]);
  // The first frame is the picture itself: it fades in standing still, then moves; back the same way.
  useEffect(() => {
    const v = video.current;
    if (!v || !shown) return;
    if (!moving) { v.pause(); const timer = window.setTimeout(() => { setShown(false); setAsked(false); }, 320); return () => window.clearTimeout(timer); }
    const timer = window.setTimeout(() => { v.play().catch(() => {}); }, 260);
    return () => window.clearTimeout(timer);
  }, [shown, moving]);
  return (
    <>
      <i className="ov-puff" data-in={ready ? '' : undefined} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} src={src} alt="" draggable={false} decoding="async" style={vars} data-in={ready ? '' : undefined} data-under={shown && moving ? '' : undefined} onLoad={() => setReady(true)} onError={() => setReady(true)} />
      {asked && (
        <video ref={video} muted loop playsInline preload="auto" tabIndex={-1} style={vars} data-on={shown && moving ? '' : undefined} onLoadedData={() => setShown(true)}>
          <source src={`/prototype-heroes/${name}.webm`} type="video/webm" />
          <source src={`${VALVE}/${name}.webm`} type="video/webm" />
        </video>
      )}
    </>
  );
}
