// Small blurred copies of a hero on a canvas: its shadow, and the mist it gathers from. A blur drawn once
// and small costs nothing afterwards; a live CSS filter costs a slow computer most of its frames.

type Source = HTMLImageElement | HTMLCanvasElement;

/** The copy stands a fifth larger than the picture, so that its blur has room (`.hf-soft`). */
const ROOM = 1.2;
const HEIGHT = 132;

/** Draws `from` (w by h) blurred into the canvas, in its own colours or all in one. */
export function drawSoftCopy(canvas: HTMLCanvasElement | null, from: Source, w: number, h: number, blur: number, colour?: string): void {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx || !w || !h) return;
  const width = Math.round((HEIGHT * w) / h);
  if (canvas.height !== HEIGHT || canvas.width !== width) { canvas.height = HEIGHT; canvas.width = width; }
  const [iw, ih] = [width / ROOM, HEIGHT / ROOM];
  ctx.globalCompositeOperation = 'copy';
  ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(from, (width - iw) / 2, (HEIGHT - ih) / 2, iw, ih);
  ctx.filter = 'none';
  if (!colour) return;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, width, HEIGHT);
}

/** The picture's soft edges (hero-figure.css masks the picture itself), for the film's canvas. */
export function softEdges(w: number, h: number, figure: HTMLElement, bottom: number): HTMLCanvasElement | null {
  if (figure.dataset.face !== undefined) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const across = ctx.createLinearGradient(0, 0, w, 0);
  for (const [at, a] of [[0, 0], [0.05, 1], [0.95, 1], [1, 0]]) across.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, w, h);
  const down = ctx.createLinearGradient(0, 0, 0, h);
  const melt = figure.dataset.melt !== undefined;
  down.addColorStop(melt ? Math.min(1, bottom * 0.66) : 0.95, '#000');
  down.addColorStop(melt ? Math.min(1, bottom * 0.97) : 1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

export const SHADOW_BLUR = 3.5;
export const drawShadow = (canvas: HTMLCanvasElement | null, from: Source, w: number, h: number) => drawSoftCopy(canvas, from, w, h, SHADOW_BLUR, '#000');
