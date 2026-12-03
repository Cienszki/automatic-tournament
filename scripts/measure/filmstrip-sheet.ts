// The pictures of filmstrip.ts: which frame was on screen at a time, how much of the screen changed
// between frames, and one contact sheet per case.

import sharp from 'sharp';

/** A screen as the browser presented it, `t` ms after the navigation started. */
export interface Frame { t: number; data: Buffer }

/** The frame that was on screen at `t`: the last one presented before it. */
export function frameAt<F extends { t: number }>(frames: readonly F[], t: number): F | undefined {
  return frames.filter((f) => f.t <= t).at(-1);
}

const SMALL = { width: 98, height: 211 };

const pixels = async (f: Frame): Promise<Buffer> =>
  sharp(f.data).resize(SMALL.width, SMALL.height, { fit: 'fill' }).greyscale().raw().toBuffer();

/** The share of pixels whose brightness differs visibly between two small pictures, in percent. */
export function changedPercent(a: Uint8Array, b: Uint8Array, threshold = 12): number {
  if (a.length !== b.length) return 100;
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > threshold) n++;
  return Math.round((n / a.length) * 1000) / 10;
}

/** Every moment at which the screen visibly changed, and how much of it did. */
export async function visibleChanges(frames: readonly Frame[]): Promise<{ t: number; changedPct: number }[]> {
  const out: { t: number; changedPct: number }[] = [];
  let previous: Buffer | undefined;
  for (const f of frames) {
    const now = await pixels(f);
    const changedPct = previous ? changedPercent(previous, now) : 0;
    if (changedPct >= 0.3) out.push({ t: Math.round(f.t), changedPct });
    previous = now;
  }
  return out;
}

const TILE = { width: 195, height: 422, gap: 6, label: 20, columns: 10 };

const label = (text: string): Buffer => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.width}" height="${TILE.label}"><text x="4" y="15" font-family="Arial" font-size="13" fill="#fff">${text}</text></svg>`,
);

/** A WebP with the screen at each time, in rows, each labelled with its time. */
export async function contactSheet(frames: readonly Frame[], times: readonly number[], file: string): Promise<void> {
  const cell = { w: TILE.width + TILE.gap, h: TILE.height + TILE.label + TILE.gap };
  const rows = Math.ceil(times.length / TILE.columns);
  const layers: sharp.OverlayOptions[] = [];
  for (const [i, t] of times.entries()) {
    const left = TILE.gap + (i % TILE.columns) * cell.w;
    const top = TILE.gap + Math.floor(i / TILE.columns) * cell.h;
    layers.push({ input: label(`${t} ms`), left, top });
    const f = frameAt(frames, t);
    if (f) layers.push({ input: await sharp(f.data).resize(TILE.width, TILE.height, { fit: 'fill' }).toBuffer(), left, top: top + TILE.label });
  }
  await sharp({ create: { width: TILE.gap + Math.min(times.length, TILE.columns) * cell.w, height: TILE.gap + rows * cell.h, channels: 3, background: '#444' } })
    .composite(layers).webp({ quality: 55 }).toFile(file);
}
