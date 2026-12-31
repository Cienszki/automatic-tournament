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

const FADE = 220;
/** How long an entrance may wait for the main hero's loop, so the hero already moves while it comes. */
const HOLD = 450;

/** The small copies stand a fifth larger than the picture, so their blur has room (`.ov-soft`). */
const SOFT = 1.2;
const SOFT_H = 132;
type Source = HTMLImageElement | HTMLCanvasElement;
/** A small blurred copy of the hero, in its own colours or all in one: a blur the browser never has to work out again. */
function soften(canvas: HTMLCanvasElement | null, from: Source, w: number, h: number, blur: number, colour?: string): void {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx || !w || !h) return;
  const width = Math.round((SOFT_H * w) / h);
  if (canvas.height !== SOFT_H || canvas.width !== width) { canvas.height = SOFT_H; canvas.width = width; }
  const [iw, ih] = [width / SOFT, SOFT_H / SOFT];
  ctx.globalCompositeOperation = 'copy';
  ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(from, (width - iw) / 2, (SOFT_H - ih) / 2, iw, ih);
  ctx.filter = 'none';
  if (colour) { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = colour; ctx.fillRect(0, 0, width, SOFT_H); }
}
/** The picture's soft edges (overview.css masks the picture), for the canvas: drawn once. */
function edges(w: number, h: number, fig: HTMLElement, bottom: number): HTMLCanvasElement | null {
  if (fig.dataset.face !== undefined) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const across = ctx.createLinearGradient(0, 0, w, 0);
  for (const [at, a] of [[0, 0], [0.05, 1], [0.95, 1], [1, 0]]) across.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.fillStyle = across; ctx.fillRect(0, 0, w, h);
  const down = ctx.createLinearGradient(0, 0, 0, h);
  const melt = fig.classList.contains('ov-melt');
  down.addColorStop(melt ? Math.min(1, bottom * 0.66) : 0.95, '#000');
  down.addColorStop(melt ? Math.min(1, bottom * 0.97) : 1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = down; ctx.fillRect(0, 0, w, h);
  return c;
}

/**
 * The loop, drawn into a canvas over the picture. The canvas starts as the picture itself, turns into
 * the loop, and always keeps its last frame, so there is no moment with nothing (or two heroes) in it:
 * not when the loop starts, not where it repeats, not when it stops. Returns how to stop it.
 */
function drawLoop(canvas: HTMLCanvasElement, img: HTMLImageElement, shadow: HTMLCanvasElement | null, name: string, fig: HTMLElement, bottom: number, fresh: () => boolean, first: () => void, over: () => void): () => void {
  const ctx = canvas.getContext('2d');
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  for (const src of [`/prototype-heroes/${name}.webm`, `${VALVE}/${name}.webm`]) { const x = document.createElement('source'); x.src = src; x.type = 'video/webm'; v.append(x); }
  // Only while the loop is mixed with the picture is its frame kept apart; then it is drawn straight in.
  const frame = document.createElement('canvas');
  const pen = frame.getContext('2d', { alpha: true });
  let mask: HTMLCanvasElement | null = null;
  let raf = 0;
  let share = -1; // how much of the loop is in the mix: 0 the picture, 1 the loop
  let to = 1;
  let last = 0;
  let took = 0;
  let count = 0;
  const [W, H] = [() => canvas.width, () => canvas.height];
  const finish = () => {
    if (!ctx) return;
    if (mask) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0); }
    if (shadow && count++ % 3 === 0) soften(shadow, canvas, W(), H(), 3.5, '#000');
  };
  const mix = () => {
    if (!ctx) return;
    ctx.globalCompositeOperation = 'copy';
    ctx.globalAlpha = share;
    ctx.drawImage(frame, 0, 0);
    if (share < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - share; ctx.drawImage(img, 0, 0, W(), H()); }
    finish();
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const fresher = v.readyState >= 2 && !v.seeking && now - took > 38; // Valve's loops have 24 pictures a second
    if (share < 0) {
      if (!fresher) return;
      canvas.width = frame.width = v.videoWidth; canvas.height = frame.height = v.videoHeight;
      mask = edges(W(), H(), fig, bottom);
      share = fresh() ? 1 : 0;
      last = took = now;
      if (pen) { pen.globalCompositeOperation = 'copy'; pen.drawImage(v, 0, 0, W(), H()); }
      mix();
      canvas.style.visibility = 'visible'; img.style.visibility = 'hidden';
      first();
      return;
    }
    const steady = share === to;
    if (!steady) { const step = (now - last) / FADE; share = to ? Math.min(1, share + step) : Math.max(0, share - step); }
    last = now;
    if (fresher && to) {
      took = now;
      const into = steady ? ctx : pen;
      if (into) { into.globalAlpha = 1; into.globalCompositeOperation = 'copy'; into.drawImage(v, 0, 0, W(), H()); }
      if (steady) finish();
    }
    if (!steady) mix();
    if (!to && share === 0) end();
  };
  const end = () => { cancelAnimationFrame(raf); img.style.visibility = ''; canvas.style.visibility = 'hidden'; if (shadow) soften(shadow, img, img.naturalWidth, img.naturalHeight, 3.5, '#000'); v.pause(); v.replaceChildren(); v.load(); over(); };
  v.play().catch(() => {});
  raf = requestAnimationFrame(tick);
  return () => {
    if (!to) return;
    to = 0;
    v.pause();
    if (share < 0) end(); else if (share === 1 && pen) { pen.globalCompositeOperation = 'copy'; pen.drawImage(canvas, 0, 0); }
  };
}

/** One hero in its box: its shadow, the picture and the loop enter together (`ov-body`); `ov-ghost` is the mist it gathers from. */
export function HeroBody({ src, name, main, vars, host }: { src: string; name: string; main: boolean; vars: React.CSSProperties; host: React.RefObject<HTMLElement> }) {
  const img = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const inside = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  const [idle, setIdle] = useState(true);
  const moving = useMoving(host, main, name);
  const bottom = Number((vars as Record<string, unknown>)['--b']) || 1;
  React.useLayoutEffect(() => { if (img.current?.complete) setReady(true); }, []);
  const enter = React.useCallback(() => { inside.current = true; setEntered(true); }, []);
  React.useLayoutEffect(() => {
    const x = img.current;
    if (!ready || !x?.naturalWidth) return;
    if (shadow.current?.offsetWidth) soften(shadow.current, x, x.naturalWidth, x.naturalHeight, 3.5, '#000');
    const lit = document.documentElement.dataset.heroIn === '3' ? getComputedStyle(x).getPropertyValue('--accent') : undefined;
    if (ghost.current?.offsetWidth) soften(ghost.current, x, x.naturalWidth, x.naturalHeight, lit ? 2 : 4, lit || undefined);
  }, [ready]);
  // The entrance waits for the picture, and a moment for the main hero's loop.
  useEffect(() => {
    if (!ready || entered) return;
    const timer = window.setTimeout(enter, main && able() && moves === 2 ? (moving ? HOLD : 80) : 0);
    return () => window.clearTimeout(timer);
  }, [ready, entered, moving, main, enter]);
  // The loop starts with the picture; one that is still leaving is let go first.
  useEffect(() => {
    if (!ready || !moving || !idle || !canvas.current || !img.current || !host.current) return;
    setIdle(false);
    stop.current = drawLoop(canvas.current, img.current, shadow.current?.offsetWidth ? shadow.current : null, name, host.current, bottom, () => !inside.current, enter, () => { stop.current = null; setIdle(true); });
  }, [ready, moving, idle, name, enter, host, bottom]);
  useEffect(() => { if (!moving) stop.current?.(); }, [moving, idle]);
  useEffect(() => () => stop.current?.(), []);
  return (
    <>
      <i className="ov-puff" data-in={entered ? '' : undefined} />
      <canvas ref={ghost} className="ov-soft ov-ghost" style={vars} data-in={entered ? '' : undefined} />
      <span className="ov-body" data-in={entered ? '' : undefined}>
        <canvas ref={shadow} className="ov-soft ov-dim" style={vars} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={src} alt="" draggable={false} decoding="async" style={vars} onLoad={() => setReady(true)} onError={() => setReady(true)} />
        <canvas ref={canvas} className="ov-loop" style={vars} />
      </span>
    </>
  );
}
