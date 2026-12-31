// The season's records: the best single game of each statistic people talk about, and the fastest win.
// The newest ones, each with who holds it, the match it came from and the record it beat, are what Start
// shows; Rekordy, the chronicle and the overview use the same list of statistics.

import { fmtClock, metric, type MetricKey } from './metrics';
import type { GameX, Model } from './model';
import { topPerfs } from './rank';

/** The statistics with a record, best known first. */
export const RECORD_METRICS = ['kills', 'assists', 'gpm', 'heroDamage', 'netWorth', 'lastHits', 'xpm', 'towerDamage', 'heroHealing', 'wards', 'stacks'] as const satisfies readonly MetricKey[];
export type RecordKey = (typeof RECORD_METRICS)[number] | 'fastestWin';

export interface NewestRecord {
  key: RecordKey;
  /** The value as the statistics print it ("23", "48.6k", "14:05"). */
  text: string;
  /** The holder: a player by the id of their games, or for the fastest win the team that won. */
  holder: { kind: 'player'; id: string; name: string; teamId: string } | { kind: 'team'; id: string; name: string };
  /** The hero of the game: the player's own; for a team, that of its best player. 0 when unknown. */
  heroId: number;
  matchId: string;
  gameId: string;
  opponentId: string;
  /** When the game began, in ms. */
  at: number;
  /** The best before this game, which the record beat. Null for the first game of its kind. */
  beaten: { text: string; holder: string; at: number } | null;
}

/** The first of a list sorted best first that is older than the record's game. */
const older = <T>(sorted: readonly T[], start: number, startOf: (x: T) => number): T | null => sorted.find((x) => startOf(x) < start) ?? null;

function playerRecord(model: Model, key: (typeof RECORD_METRICS)[number]): NewestRecord | null {
  const m = metric(key);
  const list = topPerfs(model, key, Infinity);
  const best = list[0];
  if (!best || m.get(best) <= 0) return null;
  const before = older(list, best.game.start, (p) => p.game.start);
  return {
    key, text: m.fmt(m.get(best)), heroId: best.heroId, matchId: best.game.matchId, gameId: best.game.id, at: best.game.start * 1000,
    holder: { kind: 'player', id: best.pid, name: best.player?.name ?? '', teamId: best.tid },
    opponentId: best.radiant ? best.game.dire : best.game.radiant,
    beaten: before && { text: m.fmt(m.get(before)), holder: before.player?.name ?? '', at: before.game.start * 1000 },
  };
}

const winnerOf = (g: GameX) => (g.radiantWin ? g.radiantTeam : g.direTeam);

function fastestWin(model: Model): NewestRecord | null {
  const wins = model.games.filter((g) => g.duration > 0 && winnerOf(g)).sort((a, b) => a.duration - b.duration || a.start - b.start);
  const best = wins[0];
  const winner = best && winnerOf(best);
  if (!best || !winner) return null;
  const before = older(wins, best.start, (g) => g.start);
  return {
    key: 'fastestWin', text: fmtClock(best.duration), matchId: best.matchId, gameId: best.id, at: best.start * 1000,
    // The best player of the game is the winners' in nearly every game; the hero shown must be theirs.
    heroId: (best.mvp?.tid === winner.id ? best.mvp : best.perfs.find((p) => p.tid === winner.id))?.heroId ?? 0,
    holder: { kind: 'team', id: winner.id, name: winner.name }, opponentId: best.radiant === winner.id ? best.dire : best.radiant,
    beaten: before && { text: fmtClock(before.duration), holder: winnerOf(before)?.name ?? '', at: before.start * 1000 },
  };
}

/** Every record of the season as it stands, the one set last first. Empty before the first counted game. */
export function newestRecords(model: Model, n = Infinity): NewestRecord[] {
  return [...RECORD_METRICS.map((key) => playerRecord(model, key)), fastestWin(model)]
    .filter((r): r is NewestRecord => r !== null)
    .sort((a, b) => b.at - a.at)
    .slice(0, n);
}
