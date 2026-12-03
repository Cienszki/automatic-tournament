// FIXTURE: an ending for a season whose real data stops before one.
//
// Invented here, and nowhere else: results of real matches not played yet, the rest of PDL S2's
// LAN qualifier and its LAN, playoffs for PDL S1, and the games of all of those. Everything is
// derived from the tournament's own teams by rule (seeds, tables) with fixed random seeds, so it
// is the same on every load. No row is copied into the repository.

import type { StatsDataset } from '@/features/stats';
import { standingsPerGroup } from '@/features/stats';
import { mulberry32, project, seedSim, PLACEMENT_ROUNDS, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { realFormat } from '@/components/format-preview/model';
import type { Bundle, BundleStage } from '../types';
import type { MatchDraft, Team } from '../season/world';
import { inventGames } from './games';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

interface Input { bundle: Bundle; drafts: MatchDraft[]; dataset: StatsDataset; teams: Team[] }
interface Output { drafts: MatchDraft[]; stages: BundleStage[]; dataset: StatsDataset }

/** The seed order of a Swiss field: self-reported MMR, then name (as the live site seeds it). */
export const seedOrder = (teams: readonly Team[]): Team[] =>
  [...teams].sort((a, b) => (b.seedMmr ?? -1) - (a.seedMmr ?? -1) || a.name.localeCompare(b.name));

export const toLQ = (m: Pick<MatchDraft, 'id' | 'lqStage' | 'lqSlot' | 'round' | 'a' | 'b' | 'scoreA' | 'scoreB' | 'winnerId' | 'bye'>, done: boolean): LQMatch => ({
  id: m.id, stage: m.lqStage!, slot: (m.lqSlot ?? undefined) as LQMatch['slot'], round: m.round, a: (m.a ?? m.b)!, b: m.bye ? null : m.b,
  sa: done ? m.scoreA : 0, sb: done ? m.scoreB : 0, done, winner: done ? (m.bye ? m.a ?? m.b : m.winnerId) : null,
});

const blank = (over: Partial<MatchDraft> & Pick<MatchDraft, 'id' | 'stageId' | 'stageKind' | 'round' | 'a' | 'b' | 'at'>): MatchDraft => ({
  groupId: null, matchday: null, kind: 'regular', replacesMatchId: null, bestOf: 3, bye: false, start: over.at ?? 0, end: (over.at ?? 0) + 2 * HOUR, scoreA: 0, scoreB: 0,
  winnerId: null, forfeitTeamId: null, forfeit: false, side: null, position: 0, code: null, nextWinner: null, nextLoser: null, lqStage: null, lqSlot: null, games: [], invented: true, ...over,
});

const bracketStage = (position: number, name: string, teams: number): BundleStage => ({
  id: 'invented-playoffs', position, kind: 'bracket', name, ranking: null, bestOf: 3,
  settings: { type: 'single', teams, bestOf: { default: 3, grandFinal: 5 }, visible: true, thirdPlaceMatch: false },
});

/** Evenings of a Swiss round: Tuesday to Thursday, two waves a day. */
const slot = (roundStart: number, i: number) => roundStart + Math.floor(i / 2) * DAY + (i % 2) * HOUR;

/** PDL S2: plays the qualifier out with the live engine, then the LAN of its four best teams. */
function endSwiss({ bundle, drafts, teams }: Input, stage: BundleStage): { drafts: MatchDraft[]; stages: BundleStage[] } {
  const field = seedOrder(teams.filter((t) => t.group));
  const seed = Object.fromEntries(field.map((t, i) => [t.id, i + 1]));
  const groupA = bundle.lanGroupA.filter((id) => id in seed).sort((a, b) => seed[a] - seed[b]);
  const cfg: LQConfig = { groupA, groupB: field.map((t) => t.id).filter((id) => !groupA.includes(id)), seed, placementRounds: PLACEMENT_ROUNDS };
  const mine = drafts.filter((m) => m.stageId === stage.id && m.lqStage);
  const played = (m: MatchDraft) => m.bye || m.scoreA + m.scoreB > 0;
  const sim = seedSim(seed, field.length, mulberry32(20261119));
  const done = project(cfg, mine.map((m) => toLQ(m, played(m))), {}, { play: (a, b) => sim.play(a, b), pick: sim.pick });

  const result = new Map(done.matches.map((m) => [m.id, m]));
  const real = drafts.map((m) => {
    const r = result.get(m.id);
    return r && !played(m) ? { ...m, scoreA: r.sa, scoreB: r.sb, winnerId: r.winner, invented: true } : m;
  });
  const lastReal = Math.max(...mine.map((m) => m.round));
  const firstOfLast = Math.min(...mine.filter((m) => m.round === lastReal).map((m) => m.at ?? Infinity));
  const base = Math.floor(firstOfLast / HOUR) * HOUR;
  const perRound = new Map<number, number>();
  const groupId = mine[0]?.groupId ?? null;
  const later = done.matches.filter((m) => done.projected.has(m.id)).map((m): MatchDraft => {
    const i = perRound.get(m.round) ?? 0;
    perRound.set(m.round, i + 1);
    const at = slot(base + (m.round - lastReal) * 8 * DAY + DAY, i);
    return blank({
      id: `invented-${m.id}`, stageId: stage.id, stageKind: 'swiss', groupId, round: m.round, a: m.a, b: m.b, at: m.b ? at : null, bye: !m.b,
      scoreA: m.sa, scoreB: m.sb, winnerId: m.winner, lqStage: m.stage, lqSlot: m.slot ?? null,
    });
  });
  const qualifier = [...real, ...later];

  const list = field.map((t, i) => ({ id: t.id, name: t.name, seed: i + 1 }));
  const four = realFormat(list, groupA, done.matches, done.decisions).sim.placements.filter((p) => p.lan).slice(0, 4).map((p) => p.teamId);
  const lastRound = Math.max(...qualifier.filter((m) => m.stageId === stage.id).map((m) => m.at ?? 0));
  // The second Saturday after the last round (1 January 1970 was a Thursday).
  const twoWeeks = Math.floor(lastRound / DAY) + 11;
  const lanDay = (twoWeeks + ((9 - (twoWeeks % 7)) % 7)) * DAY + 11 * HOUR;
  return { drafts: [...qualifier, ...finalFour(four, lanDay, sim.play)], stages: [...bundle.stages, bracketStage(stage.position + 1, 'LAN', 4)] };
}

function finalFour(four: string[], day: number, play: (a: string, b: string, bestOf?: 3 | 5) => [number, number]): MatchDraft[] {
  const series = (id: string, code: string, position: number, round: number, a: string, b: string, at: number, bestOf: 3 | 5, next: MatchDraft['nextWinner']) => {
    const [scoreA, scoreB] = play(a, b, bestOf);
    return blank({ id, stageId: 'invented-playoffs', stageKind: 'bracket', round, a, b, at, bestOf, scoreA, scoreB, winnerId: scoreA > scoreB ? a : b, side: next ? 'upper' : 'final', position, code, nextWinner: next });
  };
  const s1 = series('invented-sf1', 'SF1', 1, 1, four[0], four[3], day, 3, { matchId: 'invented-gf', slot: 'a' });
  const s2 = series('invented-sf2', 'SF2', 2, 1, four[1], four[2], day + 3.5 * HOUR, 3, { matchId: 'invented-gf', slot: 'b' });
  const gf = series('invented-gf', 'GF', 1, 2, s1.winnerId!, s2.winnerId!, day + 7 * HOUR, 5, null);
  return [s1, s2, gf];
}

/** PDL S1: eight teams of the final tables (four, two and two by division) play a single bracket. */
function endLeague({ bundle, drafts, teams }: Input): { drafts: MatchDraft[]; stages: BundleStage[] } {
  const tables = standingsPerGroup({
    stages: bundle.stages, groups: bundle.groups, groupTeams: bundle.groupTeams, teams,
    members: bundle.members.map((m) => ({ teamId: m.teamId, kind: m.kind, leftAt: m.left ? new Date(0) : null, mmr: m.mmr })),
    matches: drafts.map((m) => ({ id: m.id, groupId: m.groupId, round: m.round, kind: m.kind, replacesMatchId: m.replacesMatchId, teamAId: m.a, teamBId: m.b, status: 'completed' as const, scoreA: m.scoreA, scoreB: m.scoreB })),
  });
  const places = [4, 2, 2].flatMap((n, i) => tables[i]?.standings.rows.slice(0, n).map((r) => r.teamId) ?? []);
  if (places.length < 8) return { drafts, stages: bundle.stages };
  const seed = Object.fromEntries(places.map((id, i) => [id, i + 1]));
  const sim = seedSim(seed, 8, mulberry32(20260403));
  const start = Math.floor(Math.max(...drafts.map((m) => m.at ?? 0)) / DAY) * DAY + 5 * DAY + 17 * HOUR;
  const id = (round: number, pos: number) => `invented-u${round}-${pos}`;
  const out: MatchDraft[] = [];
  let field = [[0, 7], [3, 4], [1, 6], [2, 5]].map(([x, y]) => [places[x], places[y]]);
  for (let round = 1; field.length; round++) {
    const final = field.length === 1;
    const winners: string[] = [];
    field.forEach(([a, b], i) => {
      const bestOf = final ? 5 : 3;
      const [scoreA, scoreB] = sim.play(a, b, bestOf);
      winners.push(scoreA > scoreB ? a : b);
      const at = start + (round - 1) * 5 * DAY + Math.floor(i / 2) * DAY + (i % 2) * 2.5 * HOUR;
      out.push(blank({
        id: id(round, i), stageId: 'invented-playoffs', stageKind: 'bracket', round, a, b, at, bestOf, scoreA, scoreB, winnerId: winners[i], side: final ? 'final' : 'upper', position: i + 1,
        code: final ? 'GF' : `U${round}${'ABCD'[i]}`, nextWinner: final ? null : { matchId: id(round + 1, Math.floor(i / 2)), slot: i % 2 ? 'b' : 'a' },
      }));
    });
    field = final ? [] : winners.flatMap((w, i) => (i % 2 ? [] : [[w, winners[i + 1]]]));
  }
  return { drafts: [...drafts, ...out], stages: [...bundle.stages, bracketStage(Math.max(...bundle.stages.map((s) => s.position)) + 1, 'Playoffy', 8)] };
}

export function continueSeason(input: Input): Output {
  const { bundle, drafts } = input;
  const swiss = bundle.stages.find((s) => s.kind === 'swiss');
  const hasBracket = bundle.stages.some((s) => s.kind === 'bracket');
  const ended = hasBracket ? { drafts, stages: bundle.stages }
    : swiss && bundle.lanGroupA.length === 4 && drafts.some((m) => m.lqStage) ? endSwiss(input, swiss)
    : !swiss ? endLeague(input)
    : { drafts, stages: bundle.stages };
  return { drafts: ended.drafts, stages: ended.stages, dataset: inventGames(input.dataset, ended.drafts) };
}
