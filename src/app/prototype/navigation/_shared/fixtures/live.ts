// FIXTURE: the score of a game that is on. The database knows only how a game ended; its kills are
// spread over its length here, the same way every time.

import type { WorldMatch } from '../season/world';

export interface LiveGame {
  number: number;
  /** Seconds of game time. */
  clock: number;
  radiantId: string;
  direId: string;
  radiantKills: number;
  direKills: number;
  /** Positive: Radiant is ahead. */
  goldLead: number;
}

/** The game of a match that is on at `now`; null between games. */
export function liveGameOf(m: Pick<WorldMatch, 'games'> | undefined, now: number): LiveGame | null {
  const g = m?.games.find((x) => x.start <= now && x.end > now);
  if (!g) return null;
  const share = (now - g.start) / (g.end - g.start);
  const radiantKills = Math.floor(g.radiantKills * share ** 1.1);
  const direKills = Math.floor(g.direKills * share ** 0.95);
  const tilt = (g.radiantWin ? 1 : -1) * Math.max(0, share - 0.35) * 18_000;
  return { number: g.number, clock: Math.floor((now - g.start) / 1000), radiantId: g.radiant, direId: g.dire, radiantKills, direKills, goldLead: Math.round((tilt + (radiantKills - direKills) * 260) / 100) * 100 };
}
