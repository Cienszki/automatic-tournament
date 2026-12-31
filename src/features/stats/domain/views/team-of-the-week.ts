// Drużyna tygodnia or kolejki: for every part of the season, the best series at each position
// (`bestSeries`) and who came next. Pure.

import { metric } from '../metrics';
import type { Model } from '../model';
import { bestSeries, ROLES, seasonPeriods, type SeriesEntry } from '../season';
import { short } from './leaders';

export interface SeriesPick {
  player: string;
  points: number;
  /** The hero of their best game. */
  hero: number;
  rival: string | null;
  /** The series from their side, "2:1". */
  result: string | null;
  kda: number;
  kills: number;
  gpm: number;
}

/** A position in a part of the season: its best series, and the next ones. */
export interface PositionOf { role: string; best: SeriesPick; next: { player: string; points: number }[] }
/** `key` names the part of the season (`period.ts` in the components words it). */
export interface BestOfPeriod { key: string; positions: PositionOf[] }

/** How many come after the best one. */
const NEXT = 4;

const average = (e: SeriesEntry, key: 'kda' | 'kills' | 'gpm') => short(e.perfs.reduce((sum, p) => sum + metric(key).get(p), 0) / e.perfs.length);

export const pickOf = (e: SeriesEntry): SeriesPick => ({
  player: e.player.id, points: short(e.avg), hero: e.best.heroId, rival: e.opp?.id ?? null, result: e.result ?? null,
  kda: average(e, 'kda'), kills: average(e, 'kills'), gpm: average(e, 'gpm'),
});

/** The parts of the season with a game, in order. */
export function teamOfTheWeekView(model: Model, format: string): BestOfPeriod[] {
  return seasonPeriods(model, format).list.map(({ key, perfs }): BestOfPeriod => {
    const best = bestSeries(perfs);
    return {
      key,
      positions: ROLES.flatMap((role): PositionOf[] => {
        const [first, ...next] = best.filter((e) => e.player.role === role);
        return first ? [{ role, best: pickOf(first), next: next.slice(0, NEXT).map((e) => ({ player: e.player.id, points: short(e.avg) })) }] : [];
      }),
    };
  }).filter((p) => p.positions.length > 0);
}
