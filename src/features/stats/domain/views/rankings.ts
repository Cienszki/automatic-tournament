// Rankingi: the players of each position, and the teams, by their average fantasy points. The same lists
// as the rankings the site has always published (`performanceRankings`), as ids and numbers.

import type { Model } from '../model';
import { performanceRankings, RANKING_ROLES, type RankingEntry, type RankingRole } from '../rankings';

export const TEAMS = 'teams';

export interface RankingsList {
  /** A position as the statistics name it ("Soft Support"), or the teams. */
  key: string;
  /** Best first: whose, the average, and how many games count in it. */
  rows: { id: string; points: number; games: number }[];
}

/** Every position with a player, then the teams. Empty before the first scored game. */
export function rankingsView(model: Model): RankingsList[] {
  const all = performanceRankings(model);
  const list = (key: string, rows: RankingEntry[]): RankingsList => ({ key, rows: rows.map((r) => ({ id: r.id, points: r.avgScore, games: r.games })) });
  const roles = (Object.keys(RANKING_ROLES) as RankingRole[]).map((key) => list(RANKING_ROLES[key], all[key]));
  return [...roles, list(TEAMS, all.teams)].filter((l) => l.rows.length > 0);
}
