// Kolumny: how wide each column is. The newest gets the room it needs; older ones get narrower in
// order, then fold to spines. Pure.

import type { Place } from '../../_shared/places';

export const SPINE = 46;
export const ROOT = 236;
export const RAIL = 64;

export interface Need { min: number; ideal: number }

/** What a column needs, by what it shows. */
export function needOf(p: Place): Need {
  switch (p.kind) {
    case 'start': return { min: 360, ideal: 520 };
    case 'teams': return { min: 300, ideal: 360 };
    case 'tables': return { min: 340, ideal: 460 };
    case 'group': return { min: 500, ideal: 760 };
    case 'bracket': return { min: 400, ideal: 560 };
    case 'swiss': return { min: 460, ideal: 760 };
    case 'lan': return { min: 400, ideal: 560 };
    case 'schedule': return { min: 380, ideal: 460 };
    case 'match': return { min: 460, ideal: 720 };
    case 'team': return { min: 480, ideal: 680 };
    case 'player': return { min: 460, ideal: 680 };
    case 'stats': return { min: 270, ideal: 300 };
    case 'stats-advanced': return { min: 560, ideal: 960 };
    case 'stats-page': return { min: 640, ideal: 1100 };
    case 'prep': return { min: 600, ideal: 1000 };
    case 'cards': return { min: 460, ideal: 860 };
    case 'pickem': case 'fantasy': return { min: 560, ideal: 900 };
    case 'rules': case 'privacy': return { min: 440, ideal: 680 };
    case 'prizes': case 'editions': return { min: 400, ideal: 600 };
    case 'account': return { min: 520, ideal: 860 };
    case 'notifications': return { min: 340, ideal: 440 };
    case 'signin': return { min: 360, ideal: 520 };
    case 'admin': return { min: 440, ideal: 700 };
    default: return { min: 360, ideal: 520 };
  }
}

export interface Slot { x: number; w: number; spine: boolean }

/**
 * Columns in `width` px. `focus` is a column the visitor unfolded; it is shown before any other
 * except the newest. `pair`: the last two columns compare (same kind) and share the room equally.
 */
export function allocate(width: number, needs: Need[], focus: number | null, pair = false): Slot[] {
  const n = needs.length;
  if (!n) return [];
  const last = n - 1;
  const shown = new Set<number>([last]);
  const order = [...(focus !== null && focus !== last ? [focus] : []), ...Array.from({ length: n - 1 }, (_, i) => last - 1 - i).filter((i) => i !== focus)];
  const used = (set: Set<number>) => [...set].reduce((s, i) => s + needs[i].min, 0) + (n - set.size) * SPINE;
  for (const i of order) {
    const next = new Set(shown).add(i);
    if (used(next) <= width) shown.add(i);
  }
  const w = needs.map((need, i) => (shown.has(i) ? need.min : SPINE));
  let free = width - w.reduce((s, x) => s + x, 0);
  if (free < 0) w[last] = Math.max(SPINE, w[last] + free);
  free = Math.max(0, free);
  // Up to the ideal, newest first; then the newest (or the compared pair) takes the rest.
  for (const i of [last, ...order]) {
    if (!shown.has(i) || free <= 0) continue;
    const add = Math.min(free, needs[i].ideal - w[i]);
    if (add > 0) { w[i] += add; free -= add; }
  }
  if (free > 0) {
    if (pair && n > 1 && shown.has(last - 1)) {
      const total = w[last] + w[last - 1] + free;
      w[last - 1] = Math.floor(total / 2);
      w[last] = total - w[last - 1];
    } else w[last] += free;
  }
  let x = 0;
  return w.map((v, i) => { const slot = { x, w: v, spine: !shown.has(i) }; x += v; return slot; });
}
