// Liderzy: the players ranked by each statistic, by their average, their total and their best single
// game (`rankPlayers`). Sent small: a row names its player by their place in `people`. Pure.

import type { MetricGroup, MetricKey } from '../metrics';
import type { Model } from '../model';
import { rankPlayers, type RankMode } from '../rank';
import { topHeroOf } from './directory';

/** The statistics of the page, by kind, in the order they are read. */
export const LEADER_GROUPS: readonly (readonly [MetricGroup, readonly MetricKey[]])[] = [
  ['special', ['score', 'multi']],
  ['combat', ['kills', 'assists', 'deaths', 'kda', 'kp', 'heroDamage', 'streak']],
  ['farm', ['gpm', 'xpm', 'lastHits', 'denies', 'netWorth']],
  ['vision', ['wards', 'dewards', 'stacks', 'runes', 'heroHealing']],
  ['objectives', ['towerDamage', 'roshanKills', 'courierKills']],
];
export const LEADER_KEYS: readonly MetricKey[] = LEADER_GROUPS.flatMap(([, keys]) => keys);
export const LEADER_MODES: readonly RankMode[] = ['avg', 'total', 'best'];

/** Whose (their place in `people`), how much, and with which hero: their most played, or the best game's. */
export type LeaderRow = [person: number, value: number, hero: number];

export interface LeadersView { people: string[]; lists: Partial<Record<MetricKey, Record<RankMode, LeaderRow[]>>> }

/** Digits enough for every format of the site: the page rounds, once, so a view never rounds what is read. */
export const short = (v: number): number => Number(v.toPrecision(8));

export function leadersView(model: Model): LeadersView {
  const people = model.players.filter((p) => p.games > 0);
  const at = new Map(people.map((p, i) => [p.id, i]));
  const rows = (key: MetricKey, mode: RankMode): LeaderRow[] => rankPlayers(model, key, mode).flatMap((r): LeaderRow[] => {
    const i = at.get(r.player.id);
    return i === undefined ? [] : [[i, short(r.value), (mode === 'best' && r.perf?.heroId) || topHeroOf(r.player)]];
  });
  return {
    people: people.map((p) => p.id),
    lists: Object.fromEntries(LEADER_KEYS.map((key) => [key, { avg: rows(key, 'avg'), total: rows(key, 'total'), best: rows(key, 'best') }])),
  };
}
