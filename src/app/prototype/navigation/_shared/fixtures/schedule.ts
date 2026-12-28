// FIXTURE: the ordinary things of a schedule that the local database has no rows for: a new time
// being proposed, a draft penalty, a stand-in announced before a match. All by a stable rule on the
// match's id (or its place among its day's matches), the same on every load and for every visitor.

import { hashOf } from '../season/casting';
import type { SeasonMatch } from '../season/cut';
import { DAY } from '../season/time';
import type { Player, World } from '../season/world';

/** The new time a captain proposes for a match to come (about one in seven); null for the others. */
export function proposalOf(m: Pick<SeasonMatch, 'id' | 'at' | 'status' | 'a' | 'b'>): number | null {
  if (m.status !== 'upcoming' || m.at === null || !m.a || !m.b) return null;
  const h = hashOf(`move:${m.id}`);
  return h % 7 === 0 ? m.at + (1 + (h >> 4) % 2) * DAY : null;
}

/** The three levels of a draft penalty and what each takes, as on the live site (DRAFT_PENALTY_LEVELS). */
const LEVELS = [30, 70, 130] as const;
export interface DraftPenalty { teamId: string; seconds: number; /** Empty: the whole series. */ games: number[]; reason: 'late' | 'standin' }

/** Draft penalties of a match: about one match in seven has one. */
export function penaltiesOf(m: Pick<SeasonMatch, 'id' | 'a' | 'b' | 'forfeit'>): DraftPenalty[] {
  if (!m.a || !m.b || m.forfeit) return [];
  const h = hashOf(`penalty:${m.id}`);
  if (h % 7 !== 0) return [];
  return [{ teamId: (h >> 5) % 2 ? m.a : m.b, seconds: LEVELS[(h >> 8) % 3], games: (h >> 6) % 2 ? [1] : [], reason: (h >> 7) % 2 ? 'late' : 'standin' }];
}

export interface Standin { teamId: string; name: string; replaced: string | null; /** The stand-in as a player of the tournament, when they are one. */ player: Player | null; /** Empty: the whole series. */ games: number[] }

/**
 * Stand-ins announced for a match not over yet: about one in three has one, from another team's
 * line-up, for one of the five players; every other one only for the first game.
 */
export function announcedStandins(world: World, m: Pick<SeasonMatch, 'id' | 'a' | 'b'>): Standin[] {
  if (!m.a || !m.b) return [];
  const h = hashOf(`standin:${m.id}`);
  if (h % 3 !== 0) return [];
  const teamId = (h >> 4) % 2 ? m.a : m.b;
  const five = world.teamById.get(teamId)?.players.filter((p) => !p.substitute) ?? [];
  const others = world.teams.filter((x) => x.id !== m.a && x.id !== m.b && x.players.length > 2);
  const from = others[(h >> 6) % (others.length || 1)];
  const out = five[(h >> 9) % (five.length || 1)];
  const player = from?.players[from.players.length - 1];
  return out && player ? [{ teamId, name: player.name, replaced: out.name, player, games: (h >> 12) % 2 ? [1] : [] }] : [];
}
