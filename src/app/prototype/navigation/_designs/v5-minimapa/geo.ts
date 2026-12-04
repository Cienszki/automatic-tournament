// The map's fixed geometry in a 1000 x 1000 square, y down, as the Dota minimap lies: our base
// (Radiant) bottom left, the enemy's (Dire) top right, the river from the top left to the bottom
// right, three lanes. Pure.

export type Pt = [number, number];
export const SIZE = 1000;

export const TOP: Pt[] = [[112, 790], [112, 168], [168, 112], [800, 112]];
export const MID: Pt[] = [[175, 825], [825, 175]];
export const BOT: Pt[] = [[210, 888], [832, 888], [888, 832], [888, 200]];
export const RIVER: Pt[] = [[0, 300], [150, 340], [300, 400], [420, 455], [500, 500], [575, 560], [640, 690], [672, 820], [700, 1000]];

export const RADIANT_BASE: Pt = [104, 896];
export const DIRE_BASE: Pt = [896, 104];

function length(pts: Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return out;
}

/** The point at share `t` (0..1) of a polyline's length, and the direction there in degrees. */
export function along(pts: Pt[], t: number): { p: Pt; angle: number } {
  const acc = length(pts);
  const total = acc[acc.length - 1];
  const d = Math.max(0, Math.min(1, t)) * total;
  let i = 1;
  while (i < acc.length - 1 && acc[i] < d) i++;
  const [a, b] = [pts[i - 1], pts[i]];
  const k = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
  return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
}

/** A smooth SVG path through points (Catmull-Rom as cubic Béziers). */
export function smooth(pts: Pt[]): string {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export const lineOf = (pts: Pt[]): string => `M${pts.map((p) => p.join(',')).join(' L')}`;

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - (a[0] + k * dx), p[1] - (a[1] + k * dy));
}
export function distTo(p: Pt, pts: Pt[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) best = Math.min(best, distToSegment(p, pts[i - 1], pts[i]));
  return best;
}

/** Turned half a circle: the Dire's side of a Radiant spot. */
export const rot = ([x, y]: Pt): Pt => [SIZE - x, SIZE - y];

/** Trees: the same every time, wherever there is no lane, river, base or camp. */
export function trees(avoid: Pt[]): { x: number; y: number; r: number; dire: boolean }[] {
  let seed = 20260613;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const out: { x: number; y: number; r: number; dire: boolean }[] = [];
  for (let i = 0; i < 2600 && out.length < 560; i++) {
    const p: Pt = [18 + rnd() * 964, 18 + rnd() * 964];
    if (distTo(p, TOP) < 42 || distTo(p, MID) < 42 || distTo(p, BOT) < 42 || distTo(p, RIVER) < 52) continue;
    if (Math.hypot(p[0] - RADIANT_BASE[0], p[1] - RADIANT_BASE[1]) < 250 || Math.hypot(p[0] - DIRE_BASE[0], p[1] - DIRE_BASE[1]) < 250) continue;
    if (avoid.some((a) => Math.hypot(p[0] - a[0], p[1] - a[1]) < 46)) continue;
    if (out.some((t) => Math.hypot(t.x - p[0], t.y - p[1]) < 15)) continue;
    // Trees grow in clumps: keep a lone one less often.
    const near = out.filter((t) => Math.hypot(t.x - p[0], t.y - p[1]) < 46).length;
    if (near === 0 && rnd() < 0.55) continue;
    out.push({ x: p[0], y: p[1], r: 8 + rnd() * 7, dire: direSide(p) });
  }
  return out;
}

/** The river's height at x. */
function riverY(x: number): number {
  for (let i = 1; i < RIVER.length; i++) {
    const [a, b] = [RIVER[i - 1], RIVER[i]];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
  }
  return SIZE;
}
/** Which side of the river a point is on (true: the Dire's, above it). */
export const direSide = ([x, y]: Pt): boolean => y < riverY(x);

/** Spots of the stats camps: the overview's pages in our jungle, the advanced ones in theirs. */
export const RADIANT_CAMPS: Pt[] = [[440, 718], [528, 770], [600, 812], [372, 800], [474, 840], [556, 676], [330, 752], [212, 572], [270, 650], [300, 520], [232, 468]];
export const DIRE_CAMPS: Pt[] = [...RADIANT_CAMPS.map(rot), [610, 250], [700, 330]];

export const SPOTS = {
  ancientR: [132, 868] as Pt, fountainR: [42, 958] as Pt, shrineR: [266, 812] as Pt, shopR: [58, 812] as Pt, courier: [214, 690] as Pt,
  ancientD: [868, 132] as Pt, throneD: [946, 54] as Pt, entranceD: [770, 230] as Pt,
  pit: [396, 400] as Pt, secretShop: [236, 250] as Pt, outpostA: [318, 196] as Pt, outpostB: [804, 682] as Pt, tormentor: [196, 430] as Pt, ward: [640, 470] as Pt,
};
