// Test helpers: a small competition built by hand, match by match.

import { computeStandings, defaultRankingRules } from '@/features/formats';
import type { Model, PlayerX } from '@/features/stats';
import type { Contest, ContestGroup, ContestMatch, ContestStage } from '../domain/contest';
import type { PrizeRow } from '../domain/race';

export const stage = (over: Partial<ContestStage> & { id: string }): ContestStage =>
  ({ position: 1, kind: 'round_robin', status: 'active', lan: null, ...over });

export const match = (over: Partial<ContestMatch> & { id: string }): ContestMatch => ({
  stageId: 'cup', groupId: null, round: 1, kind: 'regular', replacesMatchId: null, teamAId: null, teamBId: null, status: 'scheduled', scoreA: null, scoreB: null,
  winnerTeamId: null, bracketSide: 'upper', code: null, nextWinnerMatchId: null, nextLoserMatchId: null, ...over,
});

/** A played match: the first team won. */
export const won = (id: string, winner: string, loser: string, over: Partial<ContestMatch> = {}): ContestMatch =>
  match({ id, teamAId: winner, teamBId: loser, status: 'completed', scoreA: 2, scoreB: 0, winnerTeamId: winner, ...over });

export const contest = (over: Partial<Contest>): Contest => ({ finished: false, stages: [], groups: [], matches: [], tables: [], ...over });

/** The table of a group, from the matches that carry its id. */
export function tableOf(group: ContestGroup, matches: readonly ContestMatch[]): Contest['tables'][number] {
  const rules = defaultRankingRules('round_robin');
  const standings = computeStandings({
    rules, teams: group.teamIds.map((id) => ({ id, name: id })),
    matches: matches.filter((m) => m.groupId === group.id).map((m) => ({ ...m, replaced: false })),
  });
  return { stageId: group.stageId, groupId: group.id, groupName: group.id, rules, standings };
}

/** Four teams, two semi-finals and a final: p beats q, r beats s, and p wins when `final` is played. */
export function cup(final = true, over: Partial<ContestMatch>[] = []): ContestMatch[] {
  return [
    won('s1', 'p', 'q', { nextWinnerMatchId: 'f' }), won('s2', 'r', 's', { nextWinnerMatchId: 'f' }),
    final ? won('f', 'p', 'r', { round: 2, bracketSide: 'final' }) : match({ id: 'f', round: 2, bracketSide: 'final', teamAId: 'p', teamBId: 'r' }),
  ].map((m, i) => ({ ...m, ...over[i] }));
}

export const prize = (over: Partial<PrizeRow> & { id: string }): PrizeRow => ({
  category: '', description: '', details: 'Dyplom', rule: null, quantity: null, amount: null, currency: null, imageUrl: null,
  winnerTeamId: null, winnerPlayer: null, winnerName: null, ...over,
});

interface FakePlayer { id: string; role?: string; score?: number[]; kills?: number[]; deaths?: number[]; matchId?: string }

/** A season model with only what a prize reads: each player's games in three statistics. */
export function model(players: FakePlayer[]): Model {
  const list = players.map((p) => {
    const games = Math.max(...[p.score, p.kills, p.deaths].map((x) => x?.length ?? 0));
    const perfs = Array.from({ length: games }, (_, i) => ({
      score: p.score?.[i] ?? NaN, kills: p.kills?.[i] ?? 0, deaths: p.deaths?.[i] ?? 0, game: { matchId: p.matchId ?? 'group' },
    }));
    const agg = Object.fromEntries((['score', 'kills', 'deaths'] as const).map((key) => {
      const values = perfs.filter((x) => Number.isFinite(x[key]));
      const total = values.reduce((sum, x) => sum + x[key], 0);
      const best = values.reduce<(typeof perfs)[number] | null>((b, x) => (!b || x[key] > b[key] ? x : b), null);
      return [key, { n: values.length, total, avg: values.length ? total / values.length : null, best }];
    }));
    return { id: p.id, name: p.id, role: p.role, games, perfs, agg, team: { id: 't1' } } as unknown as PlayerX;
  });
  return { players: list, minGames: 1 } as unknown as Model;
}
