// Records and leaders at the season's moment, from the stats hub's own model.

import { rankPlayers, topPerfs, type Model, type Perf } from '@/features/stats/domain/derive';
import { metric, type MetricKey } from '@/features/stats/domain/metrics';
import type { Place } from '../places';
import type { Season, SeasonMatch } from './season';
import type { Player, Role, Team } from './world';

export type { MetricKey } from '@/features/stats/domain/metrics';

export interface SeasonRecord {
  key: MetricKey;
  /** In Polish, from the stats hub ("Zabójstwa"). */
  label: string;
  value: number;
  /** The value as the hub prints it. */
  text: string;
  /** Null for a stand-in without a roster entry; `name` is always there. */
  player: Player | null;
  name: string;
  avatar: string | null;
  heroId: number;
  team: Team | null;
  opponent: Team | null;
  match: SeasonMatch | null;
  /** When the game began. */
  at: number;
  place: Place;
}

/** The records people talk about, best first. */
export const RECORD_KEYS: MetricKey[] = ['kills', 'assists', 'gpm', 'heroDamage', 'netWorth', 'lastHits', 'xpm', 'towerDamage', 'heroHealing', 'wards', 'stacks'];

const recordPlace: Place = { kind: 'stats-page', id: 'rekordy' };

function toRecord(season: Season, key: MetricKey, p: Perf): SeasonRecord {
  const m = metric(key);
  const opponentId = p.radiant ? p.game.dire : p.game.radiant;
  return {
    key, label: m.label, value: m.get(p), text: m.fmt(m.get(p)), player: season.world.playerById.get(p.pid) ?? null, name: p.player?.name ?? '?',
    avatar: p.player?.avatar ?? null, heroId: p.heroId, team: season.team(p.tid), opponent: season.team(opponentId), match: season.match(p.game.matchId),
    at: p.game.start * 1000, place: recordPlace,
  };
}

/** The best single performances of a metric so far, best first; only named players. */
export function bestOf(season: Season, key: MetricKey, n = 1): SeasonRecord[] {
  if (!season.hasStats) return [];
  return topPerfs(season.model, key, n * 3).filter((p) => p.player).slice(0, n).map((p) => toRecord(season, key, p));
}
export const recordOf = (season: Season, key: MetricKey): SeasonRecord | null => bestOf(season, key)[0] ?? null;

const kept = new WeakMap<Model, SeasonRecord[]>();
export function records(season: Season): SeasonRecord[] {
  if (!season.hasStats) return [];
  const hit = kept.get(season.model);
  if (hit) return hit;
  const list = RECORD_KEYS.flatMap((k) => recordOf(season, k) ?? []);
  kept.set(season.model, list);
  return list;
}
/** The record that fell last. */
export const newestRecord = (season: Season): SeasonRecord | null => [...records(season)].sort((a, b) => b.at - a.at)[0] ?? null;
export const recordLabel = (key: MetricKey): string => metric(key).label;

export interface Leader {
  player: Player | null;
  id: string;
  name: string;
  avatar: string | null;
  team: Team | null;
  role: Role | null;
  games: number;
  value: number;
  place: Place;
}

function leaders(season: Season, key: MetricKey, mode: 'avg' | 'total', min?: number): Leader[] {
  return rankPlayers(season.model, key, mode, min).map(({ player: p, value }) => {
    const player = season.world.playerById.get(p.id) ?? null;
    return {
      player, id: p.id, name: p.name, avatar: p.avatar ?? null, team: season.team(p.team?.id), role: (p.role as Role | undefined) ?? null, games: p.games, value,
      place: player?.place ?? { kind: 'stats-page', id: 'liderzy' },
    };
  });
}
/** Players by average performance score, of one role or of all. */
export function topPlayers(season: Season, role: Role | null, n = 5): Leader[] {
  if (!season.hasStats) return [];
  return leaders(season, 'score', 'avg', 1).filter((l) => Number.isFinite(l.value) && (!role || l.role === role)).slice(0, n);
}
export function leadersOf(season: Season, key: MetricKey, n = 5, mode: 'avg' | 'total' = 'avg'): Leader[] {
  return season.hasStats ? leaders(season, key, mode).slice(0, n) : [];
}
