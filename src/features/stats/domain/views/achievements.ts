// Osiągnięcia: each achievement with who has it, the rarest first, and where its medal lies in the
// cabinet. Pure.

import { computeAchievements, type AchievementState, type Tier } from '../achievements';
import type { Model } from '../model';
import { topHeroOf } from './directory';

export interface MedalHolder { player: string; value: number; tier: Tier; /** Of the game it was won in; else their most played. */ hero: number; /** The hero belongs to that game. */ game: boolean }
export interface Medal { id: string; thresholds: readonly [number, number, number]; byTier: readonly [number, number, number]; holders: MedalHolder[] }
/** Medals packed around the middle: where each stands and how large it is, in units of the whole shape. */
export interface Cabinet { w: number; h: number; spots: { x: number; y: number; r: number }[] }
export interface AchievementsView { medals: Medal[]; /** The one that opens: the rarest of the highest metal. */ first: string; wide: Cabinet; broad: Cabinet; slim: Cabinet }

const SHOWN = 12;
export const topTier = (byTier: readonly [number, number, number]): Tier => (byTier[2] ? 2 : byTier[1] ? 1 : 0);

const round = (v: number) => Math.round(v * 1000) / 1000;

/** Circles packed along a spiral of the box's shape: always the same places. */
export function packed(radii: readonly number[], aspect: number, gap: number): Cabinet {
  const out: { x: number; y: number; r: number }[] = [];
  const stretch = Math.sqrt(aspect);
  radii.forEach((r, i) => {
    for (let k = 0; k < 40000 && i; k++) {
      const [x, y] = [Math.cos(k * 0.09) * k * 0.012 * stretch, (Math.sin(k * 0.09) * k * 0.012) / stretch];
      if (out.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + gap)) { out.push({ x, y, r }); return; }
    }
    out.push({ x: 0, y: 0, r });
  });
  const [x0, x1] = [Math.min(...out.map((p) => p.x - p.r)), Math.max(...out.map((p) => p.x + p.r))];
  const [y0, y1] = [Math.min(...out.map((p) => p.y - p.r)), Math.max(...out.map((p) => p.y + p.r))];
  return { w: round(x1 - x0), h: round(y1 - y0), spots: out.map((p) => ({ x: round(p.x - (x0 + x1) / 2), y: round(p.y - (y0 + y1) / 2), r: round(p.r) })) };
}

/** The cabinet's shape on a computer (two thirds of the page), on an ultrawide one and on a phone. */
const [WIDE, BROAD, SLIM] = [1.2, 1.6, 0.6];

export function achievementsView(model: Model): AchievementsView {
  const list = [...computeAchievements(model)].sort((a, b) => a.unlocks.length - b.unlocks.length);
  const rare = (x: AchievementState) => x.byTier[topTier(x.byTier)];
  const first = list.filter((x) => x.unlocks.length).sort((a, b) => topTier(b.byTier) - topTier(a.byTier) || rare(a) - rare(b))[0] ?? list[0];
  // The rarer, the larger.
  const radii = list.map((x) => 1 + 0.75 * (1 - Math.min(1, x.unlocks.length / Math.max(1, model.players.length * 0.35))));
  return {
    first: first.a.id, wide: packed(radii, WIDE, 0.1), broad: packed(radii, BROAD, 0.1), slim: packed(radii, SLIM, 0.1),
    medals: list.map((x) => ({
      id: x.a.id, thresholds: x.a.thresholds, byTier: x.byTier,
      holders: x.unlocks.slice(0, SHOWN).map((u) => ({ player: u.player.id, value: u.value, tier: u.tier, hero: u.perf?.heroId || topHeroOf(u.player), game: !!u.perf })),
    })),
  };
}
