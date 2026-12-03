// A small made-up tournament for the tests: two groups of two teams, then a final.

import type { StatsDataset } from '@/features/stats';
import { PERF_NUM_FIELDS } from '@/features/stats/domain/types';
import type { TournamentConfig } from '@/types/tournament';
import type { Bundle, BundleMatch, BundleMember, BundleTeam } from '../types';
import { HOUR } from './time';

/** 1 March 2026, 18:00 in Warsaw. */
export const START = Date.UTC(2026, 2, 1, 17);
export const day = (n: number, hours = 0): number => START + n * 24 * HOUR + hours * HOUR;

const ROLES = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];
const team = (id: string, name: string, i: number): BundleTeam => ({ id, name, tag: null, logoUrl: null, motto: null, status: 'verified', captainDiscord: null, seedMmr: 5000 - i, registeredAt: i });
const roster = (teamId: string): BundleMember[] => ROLES.map((position, i) => ({
  id: `${teamId}-${i}`, teamId, steamId64: `${teamId}${i}`, kind: 'player', position, nickname: `${teamId} ${position}`, mmr: 4000, left: false, avatarUrl: null, recentHeroes: [], allHeroes: [],
}));
const match = (id: string, a: string | null, b: string | null, over: Partial<BundleMatch>): BundleMatch => ({
  id, stageId: 'groups', groupId: 'A', round: 1, matchday: null, kind: 'regular', replacesMatchId: null, a, b, bestOf: 3, status: 'completed', scheduledAt: day(0), completedAt: null,
  scoreA: 2, scoreB: 0, winnerId: a, forfeitTeamId: null, forfeitScope: null, bracketSide: null, bracketPosition: null, code: null, nextWinner: null, nextLoser: null, lqStage: null, lqSlot: null, ...over,
});

const K = PERF_NUM_FIELDS.indexOf('kills');
function games(m: BundleMatch): { games: StatsDataset['games']; kills: [number, number][] } {
  return {
    games: [0, 1].map((n) => ({ id: `${m.id}-${n}`, matchId: m.id, radiant: m.a!, dire: m.b!, radiantWin: true, duration: 1800, start: (m.scheduledAt! + n * HOUR) / 1000, firstBlood: 60, pb: [] })),
    kills: [[10, 4], [12, 6]],
  };
}

export function aBundle(over: Partial<Bundle> = {}): Bundle {
  const list: BundleMatch[] = [
    match('m1', 'red', 'blue', {}),
    match('m2', 'green', 'gold', { groupId: 'B', scheduledAt: day(1) }),
    match('m3', 'blue', 'red', { scheduledAt: day(8), scoreA: 2, scoreB: 0, winnerId: 'blue' }),
    match('final', 'red', 'green', { stageId: 'cup', groupId: null, scheduledAt: day(20), bracketSide: 'final', bracketPosition: 1, code: 'GF', scoreA: 2, scoreB: 0, winnerId: 'red' }),
  ];
  const played = list.map(games);
  const all = played.flatMap((x) => x.games);
  const kills = played.flatMap((x) => x.kills);
  const perfs: StatsDataset['perfs'] = all.flatMap((g, i) => [g.radiant, g.dire].flatMap((teamId, side) => ROLES.map((_, r) => {
    const numbers = PERF_NUM_FIELDS.map((f, n) => (n === K && r === 0 ? kills[i][side] : f === 'heroId' ? r + 1 + side * 5 : f === 'deaths' ? 1 : 0));
    return [i, `${teamId}${r}`, teamId, ...numbers] as StatsDataset['perfs'][number];
  })));
  const teams = [['red', 'Czerwoni'], ['blue', 'Niebiescy'], ['green', 'Zieloni'], ['gold', 'Żółci']].map(([id, name], i) => team(id, name, i));
  const dataset: StatsDataset = {
    tournamentId: 't', generatedAt: '2026-01-01T00:00:00.000Z', teams: teams.map(({ id, name }) => ({ id, name })),
    players: teams.flatMap((t) => roster(t.id)).map((p) => ({ id: p.steamId64!, name: p.nickname, teamId: p.teamId, role: 'Carry' })),
    matches: list.map((m) => ({ id: m.id, teamA: m.a!, teamB: m.b!, scoreA: m.scoreA!, scoreB: m.scoreB!, winnerId: m.winnerId })), games: all, perfs,
  };
  return {
    slug: 'wiosenna', id: 't', timeZone: 'Europe/Warsaw',
    config: { id: 't', slug: 'wiosenna', name: 'Test', type: 'mmr-limited', pickem: { enabled: true }, registrationEndDate: new Date(day(-10)).toISOString(), registrationStartDate: new Date(day(-20)).toISOString() } as unknown as TournamentConfig,
    stages: [{ id: 'groups', position: 1, kind: 'round_robin', name: 'Grupy', ranking: null, bestOf: 3, settings: {} }, { id: 'cup', position: 2, kind: 'bracket', name: 'Playoffy', ranking: null, bestOf: 3, settings: {} }],
    groups: ['A', 'B'].map((id, i) => ({ id, stageId: 'groups', name: `Grupa ${id}`, position: i, tier: null, color: null, medalUrl: null, highlights: [] })),
    groupTeams: [['A', 'red'], ['A', 'blue'], ['B', 'green'], ['B', 'gold']].map(([groupId, teamId]) => ({ groupId, teamId, seed: null })),
    teams, members: teams.flatMap((t) => roster(t.id)), matches: list, standins: [], rules: [{ id: 'r1', title: 'Skład drużyny', paragraphs: [{ id: 'p1', parentId: null, body: 'Drużyna może mieć dwóch rezerwowych.', commentary: null }] }],
    prizes: [], editions: [], lanGroupA: [], dataset: JSON.stringify(dataset), ...over,
  };
}
