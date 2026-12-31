// A hero's film, drawn into a canvas exactly over its picture. The canvas starts as the picture itself,
// turns into the film, and always keeps its last frame, so there is no moment with nothing (or with two
// heroes) in it: not when the film starts, not where it repeats, not when it stops.

import { drawShadow, softEdges } from './soft-copy';

/** From picture to film and back, in ms. */
const FADE = 220;
/** Valve's films have 24 pictures a second. */
const FRAME = 38;

export interface FilmParts {
  film: string;
  figure: HTMLElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  /** Drawn again from the film's frames; null when the figure has no shadow. */
  shadow: HTMLCanvasElement | null;
  /** Where the figure stands in the picture, from 0 to 1. */
  bottom: number;
  /** True while the hero has not entered yet: then the film is whole at once. */
  isFresh: () => boolean;
  onFirstFrame: () => void;
  onOver: () => void;
}

function videoOf(film: string): HTMLVideoElement {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = film;
  return video;
}

/** Starts the film; returns how to stop it. */
export function playFilm({ film, figure, img, canvas, shadow, bottom, isFresh, onFirstFrame, onOver }: FilmParts): () => void {
  const ctx = canvas.getContext('2d');
  const video = videoOf(film);
  // Only while the film is mixed with the picture is its frame kept apart; then it is drawn straight in.
  const frame = document.createElement('canvas');
  const pen = frame.getContext('2d', { alpha: true });
  let mask: HTMLCanvasElement | null = null;
  let raf = 0;
  let share = -1; // how much of the film is in the mix: 0 the picture, 1 the film; -1 before the first frame
  let to = 1;
  let last = 0;
  let took = 0;
  let count = 0;

  const finish = () => {
    if (!ctx) return;
    if (mask) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0); }
    if (shadow && count++ % 3 === 0) drawShadow(shadow, canvas, canvas.width, canvas.height);
  };
  const mix = () => {
    if (!ctx) return;
    ctx.globalCompositeOperation = 'copy';
    ctx.globalAlpha = share;
    ctx.drawImage(frame, 0, 0);
    if (share < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - share; ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }
    finish();
  };
  const end = () => {
    cancelAnimationFrame(raf);
    img.style.visibility = '';
    canvas.style.visibility = 'hidden';
    if (shadow) drawShadow(shadow, img, img.naturalWidth, img.naturalHeight);
    video.pause();
    video.removeAttribute('src');
    video.load();
    onOver();
  };
  const begin = (now: number) => {
    canvas.width = frame.width = video.videoWidth;
    canvas.height = frame.height = video.videoHeight;
    mask = softEdges(canvas.width, canvas.height, figure, bottom);
    share = isFresh() ? 1 : 0;
    last = took = now;
    if (pen) { pen.globalCompositeOperation = 'copy'; pen.drawImage(video, 0, 0, canvas.width, canvas.height); }
    mix();
    canvas.style.visibility = 'visible';
    img.style.visibility = 'hidden';
    onFirstFrame();
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const fresher = video.readyState >= 2 && !video.seeking && now - took > FRAME;
    if (share < 0) { if (fresher) begin(now); return; }
    const steady = share === to;
    if (!steady) { const step = (now - last) / FADE; share = to ? Math.min(1, share + step) : Math.max(0, share - step); }
    last = now;
    if (fresher && to) {
      took = now;
      const into = steady ? ctx : pen;
      if (into) { into.globalAlpha = 1; into.globalCompositeOperation = 'copy'; into.drawImage(video, 0, 0, canvas.width, canvas.height); }
      if (steady) finish();
    }
    if (!steady) mix();
    if (!to && share === 0) end();
  };

  video.play().catch(() => {});
  raf = requestAnimationFrame(tick);
  return () => {
    if (!to) return;
    to = 0;
    video.pause();
    if (share < 0) end();
    else if (share === 1 && pen) { pen.globalCompositeOperation = 'copy'; pen.drawImage(canvas, 0, 0); }
  };
}
