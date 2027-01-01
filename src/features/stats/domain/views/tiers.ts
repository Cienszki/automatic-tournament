// Lista tierów: heroes by how often they win and are wanted, players by their performance score, cut into
// five tiers by their place among the others. A visitor's own list moves things between tiers. Pure.

import type { Model } from '../model';
import { pctRank } from '../rank';
import { short } from './leaders';

export const TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
export type Tier = (typeof TIERS)[number];
/** The share of the others a thing must be better than, for each tier but the last. */
const CUT = [0.92, 0.75, 0.5, 0.25];

export interface TieredHero { id: number; score: number; picks: number; bans: number; wins: number }
export interface TiersView {
  /** The visitor's own list is kept in their browser under this name. */
  season: string;
  /** Best first; heroes picked or banned at least three times. */
  heroes: TieredHero[];
  players: { id: string; score: number }[];
}

export function tiersView(model: Model): TiersView {
  const hs = model.heroes.filter((h) => h.contest >= 3);
  const most = Math.max(1, ...hs.map((h) => h.contest));
  return {
    season: model.ds.tournamentId,
    heroes: hs.map((h) => ({ id: h.heroId, picks: h.picks, bans: h.bans, wins: h.wins, score: short(0.6 * ((h.wins + 3) / (h.picks + 6)) + 0.24 * (h.contest / most)) })).sort((a, b) => b.score - a.score),
    players: model.players.filter((p) => p.games >= Math.min(model.minGames, 3) && p.agg.score.avg !== null)
      .map((p) => ({ id: p.id, score: short(p.agg.score.avg!) })).sort((a, b) => b.score - a.score),
  };
}

/** The tier of each, by its place among these. */
export function tiered(scores: readonly number[]): Tier[] {
  const all = [...scores];
  return all.map((v) => { const rank = pctRank(all, v); return TIERS[CUT.findIndex((c) => rank >= c)] ?? 'D'; });
}
