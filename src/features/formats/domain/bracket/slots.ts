// Who can still come to an open place of a bracket. Pure.

export interface SlotMatch {
  id: string;
  a: string | null;
  b: string | null;
  winnerId: string | null;
  status: string;
  /** Where each side comes from: the winner or the loser of an earlier match. */
  feeders: Record<'a' | 'b', { matchId: string; result: 'winner' | 'loser' } | null>;
}

type Slots = ReadonlyMap<string, SlotMatch>;
type Side = 'a' | 'b';

/** Whether a place still waits for the team of an earlier match. */
export const isOpenSlot = (m: SlotMatch, side: Side): boolean => m.status !== 'bye' && !m[side] && m.feeders[side] !== null;

/**
 * Everyone who can still come to a place: the teams of the match before it, or of the matches before
 * that one. Null while a place among those is itself open to nobody known; empty when nobody will
 * ever come, because a free pass has no loser (`isClosedSlot`).
 */
export function slotCandidates(byId: Slots, m: SlotMatch, side: Side): string[] | null {
  const feeder = m.feeders[side];
  const from = feeder && byId.get(feeder.matchId);
  if (!from) return null;
  if (from.winnerId && from.a && from.b) return [feeder.result === 'winner' ? from.winnerId : from.winnerId === from.a ? from.b : from.a];
  const both = (['a', 'b'] as const).map((s) => (from[s] ? [from[s]!] : from.status === 'bye' && !from.feeders[s] ? [] : slotCandidates(byId, from, s)));
  // Somebody is alone in that match: the one who comes to it wins it, and it has no loser.
  if (feeder.result === 'loser' && both.some((list) => list?.length === 0)) return [];
  return both[0] && both[1] ? [...new Set([...both[0], ...both[1]])] : null;
}

/** Whether nobody will ever come to a place: the match before it is a free pass and the place is its loser's. */
export const isClosedSlot = (byId: Slots, m: SlotMatch, side: Side): boolean => isOpenSlot(m, side) && slotCandidates(byId, m, side)?.length === 0;
