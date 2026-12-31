// A smooth line through points, for charts drawn in a box from 0 to 1 and stretched by the style sheet:
// the bend depends only on the way across, so it stretches with the box. Pure.

export type Point = readonly [x: number, y: number];
const p = (v: number) => Number(v.toFixed(4));

/** `flat`: how much of the way between two points leaves and arrives level. */
export function curve(points: readonly Point[], flat = 0.42): string {
  return points.map(([x, y], i) => {
    if (!i) return `M${p(x)} ${p(y)}`;
    const [a, b] = points[i - 1];
    const m = (x - a) * flat;
    return `C${p(a + m)} ${p(b)} ${p(x - m)} ${p(y)} ${p(x)} ${p(y)}`;
  }).join('');
}
