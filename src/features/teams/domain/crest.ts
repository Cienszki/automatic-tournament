// What the site needs to know about a team's logo to draw it: the team's one colour, and how the
// drawing sits in the picture, so that it can stand in a slanted stripe without being cut. Worked out
// once from the pixels when a logo arrives (the import, scripts/crests) and stored in `teams.crest`:
// a browser would have to download every logo first, and the page would change colour while it loads.

import type { TeamCrest } from '@/platform/db/schema/json';

/** Pixels as RGBA bytes, row by row. */
export interface Pixels { width: number; height: number; data: Uint8Array | Uint8ClampedArray }

/** The stripes lean this much, so a drawing's reach is measured between two lines leaning the same. */
export const SLANT_DEG = 16;
export const SLANT = Math.tan((SLANT_DEG * Math.PI) / 180);

/** The colour is read from this many pixels a side: fine detail and JPEG noise would only blur it. */
const COLOR_SIDE = 40;
const HUE_BINS = 18;
/** A hue covering less of the logo than this does not describe it. */
const LEAST_SHARE = 0.04;

function toHsl(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 510;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = d / (255 - Math.abs(mx + mn - 255));
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/**
 * The logo's strongest hue, tuned to work as an accent; null for a grey logo. The same rule as the
 * published site's teams section, which read the logo in the browser.
 */
export function logoColor(px: Pixels): string | null {
  const data = shrink(px, COLOR_SIDE);
  const bins = Array.from({ length: HUE_BINS }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  let seen = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    seen++;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const [h, s, l] = toHsl(r, g, b);
    if (s < 0.25 || l < 0.1 || l > 0.9) continue;
    const bin = bins[Math.floor((h % 360) / (360 / HUE_BINS))];
    bin.w += s; bin.r += r * s; bin.g += g * s; bin.b += b * s;
  }
  const best = bins.reduce((a, x) => (x.w > a.w ? x : a));
  if (!seen || best.w < seen * LEAST_SHARE) return null;
  const [h, s, l] = toHsl(best.r / best.w, best.g / best.w, best.b / best.w);
  return `hsl(${Math.round(h) % 360} ${Math.round(Math.max(s, 0.55) * 100)}% ${Math.round(Math.min(0.62, Math.max(0.5, l)) * 100)}%)`;
}

/** The picture averaged down to `side` by `side` pixels, colours weighed by how opaque they are. */
function shrink({ width, height, data }: Pixels, side: number): number[] {
  const sums = new Float64Array(side * side * 5);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      const to = (Math.floor((y * side) / height) * side + Math.floor((x * side) / width)) * 5;
      const alpha = data[from + 3];
      for (let c = 0; c < 3; c++) sums[to + c] += data[from + c] * alpha;
      sums[to + 3] += alpha;
      sums[to + 4]++;
    }
  }
  const out: number[] = [];
  for (let i = 0; i < sums.length; i += 5) {
    const alpha = sums[i + 3];
    out.push(...(alpha ? [sums[i] / alpha, sums[i + 1] / alpha, sums[i + 2] / alpha, alpha / sums[i + 4]] : [0, 0, 0, 0]));
  }
  return out;
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** Pixels along the four edges, as offsets into the data. */
function edgeOffsets({ width, height }: Pixels): number[] {
  const out: number[] = [];
  for (let x = 0; x < width; x++) out.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) out.push(y * width, y * width + width - 1);
  return out.map((i) => i * 4);
}

const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
/** How different two colours may be and still be the same background (JPEG noise, a soft vignette). */
const SAME = 34;
/** The share of the edge that must have the background's colour; below it the logo is a photo. */
const EVEN_EDGE = 0.9;

/** A see-through logo may still touch the picture's edge with its drawing. */
const CLEAR_EDGE = 0.7;

/** The colour the logo stands on: '' see-through, a hex colour, or null for a photo or a flag. */
export function logoBackground(px: Pixels): string | null {
  const edge = edgeOffsets(px);
  const { data } = px;
  const clear = edge.filter((i) => data[i + 3] < 40).length;
  if (clear >= edge.length * CLEAR_EDGE) return '';
  const solid = edge.filter((i) => data[i + 3] >= 200);
  if (solid.length < edge.length * EVEN_EDGE) return null;
  const mid = [0, 1, 2].map((c) => median(solid.map((i) => data[i + c])));
  const same = solid.filter((i) => distance(data, i, mid) < SAME).length;
  return same >= edge.length * EVEN_EDGE ? `#${mid.map(hex).join('')}` : null;
}

const distance = (data: ArrayLike<number>, i: number, [r, g, b]: number[]) => Math.max(Math.abs(data[i] - r), Math.abs(data[i + 1] - g), Math.abs(data[i + 2] - b));

/**
 * How far the drawing reaches on its background, in widths of the logo: `x` between two lines leaning
 * like the stripes, `y` from top to bottom. The outermost sliver of the drawing (a thin tip, dust,
 * a faint glow) does not count, so it cannot shrink the crest.
 */
export function drawingReach(px: Pixels, background: string): { x: [number, number]; y: [number, number] } | null {
  const { width, height, data } = px;
  const rgb = background ? [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16)) : null;
  const lean = Math.ceil(SLANT * height);
  const columns = new Array<number>(width + lean + 1).fill(0);
  const rows = new Array<number>(height).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const drawn = rgb ? data[i + 3] >= 40 && distance(data, i, rgb) >= SAME : data[i + 3] >= 40;
      if (!drawn) continue;
      rows[y]++;
      columns[Math.round(x + SLANT * y)]++;
    }
  }
  const x = reach(columns), y = reach(rows);
  if (!x || !y) return null;
  const at = (n: number) => Math.round((n / width) * 1000) / 1000;
  return { x: [at(x[0]), at(x[1])], y: [at(y[0]), at(y[1])] };
}

/** This share of the drawing may stick out at each end. */
const SLIVER = 0.003;

function reach(counts: readonly number[]): [number, number] | null {
  const total = counts.reduce((a, n) => a + n, 0);
  if (!total) return null;
  const edge = (order: readonly number[]) => {
    let sum = 0;
    return order.findIndex((n) => (sum += n) > total * SLIVER);
  };
  return [edge(counts), counts.length - edge([...counts].reverse())];
}

/** This many colours, covering this share of the picture, make a flag; a photo has dozens. */
const FLAG = { colors: 3, share: 0.9 };

/** Whether a picture without a background is a flag: a few even areas that run to its edges. */
export function isFlag(px: Pixels): boolean {
  const data = shrink(px, COLOR_SIDE);
  let left = Array.from({ length: data.length / 4 }, (_, i) => i * 4);
  const all = left.length;
  for (let n = 0; n < FLAG.colors; n++) {
    const counts = new Map<number, number[]>();
    for (const i of left) {
      const key = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
      counts.set(key, [...(counts.get(key) ?? []), i]);
    }
    const most = [...counts.values()].reduce((a, b) => (b.length > a.length ? b : a), []);
    if (!most.length) break;
    const mid = [0, 1, 2].map((c) => median(most.map((i) => data[i + c])));
    left = left.filter((i) => distance(data, i, mid) >= SAME);
  }
  return left.length <= all * (1 - FLAG.share);
}

/** Everything `teams.crest` holds, from the logo's pixels and its own size. */
export function crestOf(logo: string, px: Pixels, size: { width: number; height: number } = px): TeamCrest {
  const crest: TeamCrest = { logo, ratio: Math.round((size.width / size.height) * 1000) / 1000 };
  const color = logoColor(px);
  if (color) crest.color = color;
  const background = logoBackground(px);
  const drawing = background === null ? null : drawingReach(px, background);
  if (background !== null && drawing) Object.assign(crest, { background, x: drawing.x, y: drawing.y });
  else crest.flag = background === null && isFlag(px);
  return crest;
}
