// Giełda graczy: a player's price is their form, moved by every game a third of the way to that game's
// points. Pure.

import type { Model } from '../model';
import { scored } from '../season';
import { short } from './leaders';

/** How far one game moves the price; how many games back the change is counted from. */
const [STEP, BACK] = [0.35, 3];

export interface Trade { hero: number; score: number; win: boolean }
/** One price for each game; `change`: against the price before the last three. */
export interface Stock { player: string; prices: number[]; games: Trade[]; now: number; change: number }
export type StocksView = Stock[];

export function stocksView(model: Model): StocksView {
  return model.players.flatMap((p): Stock[] => {
    const games = scored(p.perfs);
    if (games.length < 2) return [];
    let price = games[0].score;
    const prices = games.map((g, i) => (i ? (price += STEP * (g.score - price)) : price));
    const was = prices[Math.max(0, prices.length - 1 - BACK)];
    return [{
      player: p.id, prices: prices.map((v) => Math.round(v * 1000) / 1000), now: short(price), change: was > 0.5 ? short((price - was) / was) : 0,
      games: games.map((g) => ({ hero: g.heroId, score: short(g.score), win: g.win })),
    }];
  }).sort((a, b) => b.now - a.now);
}
