// Ostatnie rekordy on Start, without React: the season's records (the best single game of each metric
// people talk about, and the fastest win), newest first, each with who holds it, the match it came from,
// and the record it beat (the best before that game), when there was one.

import { topPerfs, type GameX, type Model, type Perf } from '@/features/stats/domain/derive';
import { fmtClock, metric } from '@/features/stats/domain/metrics';
import { RECORD_KEYS } from '../../_shared/season/numbers';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import type { Player, Team } from '../../_shared/season/world';

export type Holder =
  | { kind: 'player'; name: string; avatar: string | null; player: Player | null; team: Team | null }
  | { kind: 'team'; name: string; team: Team | null };

export interface StartRecord {
  key: string;
  /** What the record is, in Polish ("Zabójstwa", "Najszybsza wygrana"). */
  label: string;
  /** The value as the stats hub prints it. */
  text: string;
  holder: Holder;
  /** The hero of the game (a player's own; for a team, its best player's). 0 when unknown. */
  heroId: number;
  match: SeasonMatch | null;
  opponent: Team | null;
  /** When the game began, in ms. */
  at: number;
  /** The best before this game, which the record beat. Null for the first game of its kind. */
  beaten: { text: string; holder: string; at: number } | null;
}

/** Polish only, as the prototype is. */
export const FASTEST_WIN = 'Najszybsza wygrana';

/** A record before it is tied to the season: the performance (a player's) or the winner (a team's). */
type Raw = Omit<StartRecord, 'match' | 'opponent' | 'holder'> & { game: GameX; perf?: Perf; winner?: string };

const byModel = new WeakMap<Model, Raw[]>();

/** The best performance strictly before the record's game, in a list sorted best first. */
function before<T extends { start: number }>(sorted: readonly T[], start: number): T | null {
  return sorted.find((x) => x.start < start) ?? null;
}

function raw(model: Model): Raw[] {
  const hit = byModel.get(model);
  if (hit) return hit;
  const out: Raw[] = [];
  for (const key of RECORD_KEYS) {
    const m = metric(key);
    const list = topPerfs(model, key, Infinity);
    const best = list[0];
    if (!best) continue;
    const prev = before(list.map((p) => ({ p, start: p.game.start })), best.game.start)?.p ?? null;
    out.push({
      key, label: m.label, text: m.fmt(m.get(best)), heroId: best.heroId, at: best.game.start * 1000, perf: best, game: best.game,
      beaten: prev ? { text: m.fmt(m.get(prev)), holder: prev.player?.name ?? '?', at: prev.game.start * 1000 } : null,
    });
  }
  const winnerOf = (g: GameX) => (g.radiantWin ? g.radiantTeam : g.direTeam);
  const wins = [...model.games].filter((g) => g.duration > 0 && winnerOf(g)).sort((a, b) => a.duration - b.duration || a.start - b.start);
  const fastest = wins[0];
  if (fastest) {
    const prev = before(wins, fastest.start);
    out.push({
      key: 'fastestWin', label: FASTEST_WIN, text: fmtClock(fastest.duration), heroId: fastest.mvp?.heroId ?? 0, at: fastest.start * 1000, game: fastest,
      winner: winnerOf(fastest)!.id, beaten: prev ? { text: fmtClock(prev.duration), holder: winnerOf(prev)?.name ?? '?', at: prev.start * 1000 } : null,
    });
  }
  byModel.set(model, out);
  return out;
}

/** The season's records, newest first. */
export function startRecords(season: Season, n = 3): StartRecord[] {
  if (!season.hasStats) return [];
  return [...raw(season.model)].sort((a, b) => b.at - a.at).slice(0, n).map(({ perf, game, winner, ...r }) => {
    const match = season.match(game.matchId);
    if (perf) {
      const opponentId = perf.radiant ? game.dire : game.radiant;
      return {
        ...r, match, opponent: season.team(opponentId),
        holder: { kind: 'player', name: perf.player?.name ?? '?', avatar: perf.player?.avatar ?? null, player: season.world.playerById.get(perf.pid) ?? null, team: season.team(perf.tid) },
      };
    }
    const team = season.team(winner ?? null);
    return { ...r, match, opponent: season.team(game.radiant === winner ? game.dire : game.radiant), holder: { kind: 'team', name: team?.name ?? '?', team } };
  });
}
