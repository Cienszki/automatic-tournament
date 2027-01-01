// Dossier gracza: each player's numbers against the others of their position, and their latest games.
// Pure.

import type { MetricKey } from '../metrics';
import type { Model, PlayerX } from '../model';
import { opponentOf, pctRank } from '../rank';
import { ROLES, scored } from '../season';
import type { StatsLinks } from './directory';
import { short } from './leaders';

/** The numbers of the page, in their order. */
const SHOWN: readonly MetricKey[] = ['score', 'kda', 'kp', 'gpm', 'heroDamage', 'lastHits', 'wards', 'towerDamage'];
/** The most games the widest page has room for. */
const GAMES = 16;

/** `share`: how much of the position's players they beat, from 0 to 1. */
export interface Standing { key: MetricKey; value: number; place: number; of: number; share: number }
export interface PlayedGame { hero: number; win: boolean; kda: string; score: number | null; rival: string | null; match: string | null }
export interface Dossier { score: number | null; wins: number; losses: number; heroes: number; standing: Standing[]; /** The latest first. */ games: PlayedGame[] }
export interface DossierView { first: string; people: Record<string, Dossier> }

function standing(model: Model, p: PlayerX): Standing[] {
  const peers = model.players.filter((x) => x.role === p.role && x.games >= Math.min(model.minGames, p.games));
  return SHOWN.flatMap((key) => {
    const value = p.agg[key].avg;
    if (value === null) return [];
    const pool = peers.map((x) => x.agg[key].avg).filter((x): x is number => x !== null);
    return [{ key, value: short(value), place: pool.filter((x) => x > value).length + 1, of: pool.length, share: Math.round(pctRank(pool, value) * 100) / 100 }];
  });
}

/** The best performance score of the season's middle players; without one, of anybody. */
export function firstPlayer(model: Model): string {
  const best = model.players.map((p) => ({ p, list: scored(p.perfs) })).filter((x) => x.list.length).map((x) => ({ p: x.p, v: x.list.reduce((a, g) => a + g.score, 0) / x.list.length })).sort((a, b) => b.v - a.v);
  return (best.find((x) => x.p.role === ROLES[1]) ?? best[0])?.p.id ?? model.players.find((p) => p.games)?.id ?? '';
}

export function dossierView(model: Model, links: StatsLinks): DossierView {
  return {
    first: firstPlayer(model),
    people: Object.fromEntries(model.players.filter((p) => p.games > 0).map((p): [string, Dossier] => [p.id, {
      score: p.agg.score.avg === null ? null : short(p.agg.score.avg), wins: p.wins, losses: p.losses, heroes: p.heroes.length, standing: standing(model, p),
      games: [...p.perfs].sort((a, b) => b.game.start - a.game.start).slice(0, GAMES).map((g) => ({
        hero: g.heroId, win: g.win, kda: `${g.kills}/${g.deaths}/${g.assists}`, score: Number.isFinite(g.score) ? short(g.score) : null, rival: opponentOf(g)?.id ?? null, match: links.match(g.game.matchId),
      })),
    }])),
  };
}
