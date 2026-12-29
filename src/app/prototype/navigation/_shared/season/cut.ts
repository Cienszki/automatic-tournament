// The heavy part of a Season: the story cut between two events. Everything that does not depend on
// the exact minute (which matches are over, the tables, the dataset) is computed once per gap
// between events and kept, so scrubbing through time costs nothing inside a gap.

import { standingsPerGroup, deriveModel, type GroupStandings, type Model, type StatsDataset } from '@/features/stats';
import type { InputMatch } from '@/features/stats';
import { hashOf } from './casting';
import { DAY } from './time';
import type { World, WorldMatch } from './world';

export type MatchStatus = 'upcoming' | 'live' | 'done' | 'bye';

/** A match as it looks at the moment: nothing of the future in it. */
export interface SeasonMatch extends Omit<WorldMatch, 'a' | 'b' | 'scoreA' | 'scoreB' | 'winnerId' | 'forfeit' | 'forfeitTeamId' | 'games'> {
  a: string | null;
  b: string | null;
  status: MatchStatus;
  /** Null until the match has started. */
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
  forfeit: boolean;
  /** The last day to play it, for a match the captains have not dated yet (a league, a Swiss); null otherwise. */
  deadline?: number | null;
  /** Games that are over. */
  games: WorldMatch['games'];
}

export interface Cut {
  key: string;
  matches: SeasonMatch[];
  byId: ReadonlyMap<string, SeasonMatch>;
  tables: GroupStandings[];
  /** Computed on first use. */
  dataset: () => StatsDataset;
  model: () => Model;
}

/** How many events are over at `at`. */
export function eventIndex(events: readonly number[], at: number): number {
  let lo = 0;
  let hi = events.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (events[mid] <= at) lo = mid + 1; else hi = mid; }
  return lo;
}

/** Whether the pairing is known: a Swiss round once the round before is over, a bracket slot once its feeder is. */
function knowledge(world: World, at: number) {
  const stagePos = new Map(world.stages.map((s) => [s.id, s.position]));
  const stageEnd = new Map<number, number>();
  for (const m of world.matches) if (!m.bye) { const p = stagePos.get(m.stageId) ?? 0; stageEnd.set(p, Math.max(stageEnd.get(p) ?? 0, m.end)); }
  const stagesBeforeDone = (m: WorldMatch) => [...stageEnd].every(([p, end]) => p >= (stagePos.get(m.stageId) ?? 0) || end <= at);
  const roundEnd = new Map<string, number>();
  for (const m of world.matches) if (m.stageKind === 'swiss' && !m.bye) { const k = `${m.stageId}:${m.round}`; roundEnd.set(k, Math.max(roundEnd.get(k) ?? 0, m.end)); }
  const swissKnown = (m: WorldMatch) => m.round <= 1 || (roundEnd.get(`${m.stageId}:${m.round - 1}`) ?? 0) <= at;
  const slotKnown = (m: WorldMatch, side: 'a' | 'b'): boolean => {
    const feeder = side === 'a' ? m.feederA : m.feederB;
    if (!feeder) return stagesBeforeDone(m);
    const from = world.matchById.get(feeder.matchId);
    return !from || (from.end <= at && stagesBeforeDone(m));
  };
  return { swissKnown, slotKnown };
}

/**
 * FIXTURE: matches whose captains have not agreed on a time yet. Where the captains set every time
 * (an MMR-limited tournament), a match has one only once both its teams are known and they agreed,
 * two to five days ahead; until then it has the organizer's deadline (real), in the playoffs the
 * round's. Elsewhere every stored match has its date, so
 * about one in three of a league's or a Swiss's matches more than two days away loses it until then,
 * with the Sunday that ends its round as the deadline.
 */
function undated(world: World, at: number, known: (m: WorldMatch) => boolean): (m: WorldMatch) => { deadline: number | null } | null {
  if (world.bundle.config.type === 'mmr-limited') {
    const stored = new Map(world.bundle.matches.map((m) => [m.id, m.deadlineAt ?? null]));
    const ofRound = (m: WorldMatch) => world.matches.filter((x) => x.stageId === m.stageId && x.round === m.round && x.side === m.side).map((x) => stored.get(x.id)).filter((x): x is number => !!x);
    return (m) => {
      if (m.at === null) return null;
      if (known(m) && m.at - at < (2 + hashOf(`agreed:${m.id}`) % 4) * DAY) return null;
      const all = m.stageKind === 'bracket' ? ofRound(m) : [];
      return { deadline: all.length ? Math.min(...all) : stored.get(m.id) ?? null };
    };
  }
  const roundOf = (m: WorldMatch) => `${m.stageId}:${m.round}:${m.matchday}`;
  const last = new Map<string, number>();
  for (const m of world.matches) if (m.at !== null) last.set(roundOf(m), Math.max(last.get(roundOf(m)) ?? 0, m.at));
  return (m) => {
    if (m.at === null || m.stageKind === 'bracket' || m.at - at < 2 * DAY || hashOf(`date:${m.id}`) % 3 !== 0) return null;
    const end = last.get(roundOf(m)) ?? m.at;
    const day = new Date(end).getUTCDay();
    return { deadline: end + ((7 - day) % 7) * DAY };
  };
}

function cutMatches(world: World, at: number): SeasonMatch[] {
  if (at < world.registration.draw) return [];
  const { swissKnown, slotKnown } = knowledge(world, at);
  const waiting = undated(world, at, (m) => m.stageKind !== 'bracket' || (slotKnown(m, 'a') && slotKnown(m, 'b')));
  return world.matches.flatMap((m): SeasonMatch[] => {
    if (m.stageKind === 'swiss' && !swissKnown(m)) return [];
    // A replay is announced once the match it replaces is over.
    if (m.replacesMatchId && (world.matchById.get(m.replacesMatchId)?.end ?? 0) > at) return [];
    const bracket = m.stageKind === 'bracket';
    const a = bracket && !slotKnown(m, 'a') ? null : m.a;
    const b = bracket && !slotKnown(m, 'b') ? null : m.b;
    if (m.bye) return [{ ...m, a, b, deadline: null, status: 'bye', scoreA: null, scoreB: null, winnerId: m.end <= at ? m.winnerId ?? a ?? b : null, forfeit: false, games: [] }];
    const status: MatchStatus = m.end <= at ? 'done' : m.start <= at ? 'live' : 'upcoming';
    if (status === 'done') return [{ ...m, status, deadline: null }];
    const games = m.games.filter((g) => g.end <= at);
    const won = (id: string | null) => games.filter((g) => (g.radiantWin ? g.radiant : g.dire) === id).length;
    const live = status === 'live';
    const wait = live ? null : waiting(m);
    return [{ ...m, at: wait ? null : m.at, deadline: wait?.deadline ?? null, a, b, status, scoreA: live ? won(m.a) : null, scoreB: live ? won(m.b) : null, winnerId: null, forfeit: false, games }];
  });
}

const toRow = (m: SeasonMatch): Pick<InputMatch, 'id' | 'groupId' | 'round' | 'kind' | 'replacesMatchId' | 'teamAId' | 'teamBId' | 'status' | 'scoreA' | 'scoreB'> => ({
  id: m.id, groupId: m.groupId, round: m.round, kind: m.kind, replacesMatchId: m.replacesMatchId, teamAId: m.a, teamBId: m.b,
  status: m.status === 'done' ? 'completed' : m.status === 'bye' ? 'bye' : 'scheduled',
  scoreA: m.status === 'done' ? m.scoreA : m.status === 'bye' ? 2 : null, scoreB: m.status === 'done' ? m.scoreB : m.status === 'bye' ? 0 : null,
});

function cutDataset(world: World, matches: SeasonMatch[], at: number): StatsDataset {
  const ds = world.dataset;
  const index = new Map<number, number>();
  const games = ds.games.filter((g, i) => {
    if ((g.start + g.duration) * 1000 > at) return false;
    index.set(i, index.size);
    return true;
  });
  const perfs: StatsDataset['perfs'] = [];
  for (const row of ds.perfs) {
    const i = index.get(row[0]);
    if (i !== undefined) { const [, ...rest] = row; perfs.push([i, ...rest] as (typeof perfs)[number]); }
  }
  const byMatch = new Map(ds.matches.map((m) => [m.id, m]));
  const done = matches.filter((m) => m.status === 'done' && m.a && m.b).map((m) => byMatch.get(m.id) ?? {
    id: m.id, ...(m.groupId ? { groupId: m.groupId } : {}), teamA: m.a!, teamB: m.b!, scoreA: m.scoreA ?? 0, scoreB: m.scoreB ?? 0, winnerId: m.winnerId, round: m.round,
    ...(m.matchday !== null ? { matchday: m.matchday } : {}), ...(m.stageKind === 'bracket' ? { isPlayoff: true, ...(m.code ? { playoffCode: m.code } : {}) } : {}), completedAt: m.end,
  });
  return { ...ds, games, perfs, matches: done };
}

const MAX_KEPT = 80;
const kept = new WeakMap<World, Map<string, Cut>>();

export function cutAt(world: World, at: number): Cut {
  let mine = kept.get(world);
  if (!mine) { mine = new Map(); kept.set(world, mine); }
  const key = String(eventIndex(world.events, at));
  const hit = mine.get(key);
  if (hit) return hit;
  const matches = cutMatches(world, at);
  const tables = standingsPerGroup({
    stages: world.stages, groups: world.groups.map((g, i) => ({ id: g.id, stageId: g.stageId, name: g.name, position: i })), groupTeams: world.bundle.groupTeams, teams: world.teams,
    members: world.bundle.members.map((m) => ({ teamId: m.teamId, kind: m.kind, leftAt: m.left ? new Date(0) : null, mmr: m.mmr })),
    matches: matches.map(toRow),
  });
  let dataset: StatsDataset | null = null;
  let model: Model | null = null;
  const cut: Cut = {
    key, matches, byId: new Map(matches.map((m) => [m.id, m])), tables,
    dataset: () => (dataset ??= cutDataset(world, matches, at)),
    model: () => (model ??= deriveModel(cut.dataset())),
  };
  if (mine.size >= MAX_KEPT) mine.delete(mine.keys().next().value as string);
  mine.set(key, cut);
  return cut;
}
