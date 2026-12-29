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

/** Whether a place still waits for the team of an earlier match. */
export const isOpenSlot = (m: SlotMatch, side: 'a' | 'b'): boolean => m.status !== 'bye' && !m[side] && m.feeders[side] !== null;

/**
 * Everyone who can still come to a place: the teams of the match before it, or of the matches before
 * that one. Null while a place among those is itself open to nobody known.
 */
export function slotCandidates(byId: ReadonlyMap<string, SlotMatch>, m: SlotMatch, side: 'a' | 'b'): string[] | null {
  const feeder = m.feeders[side];
  const from = feeder && byId.get(feeder.matchId);
  if (!from) return null;
  if (from.winnerId && from.a && from.b) return [feeder.result === 'winner' ? from.winnerId : from.winnerId === from.a ? from.b : from.a];
  const both = (['a', 'b'] as const).map((s) => (from[s] ? [from[s]!] : slotCandidates(byId, from, s)));
  return both[0] && both[1] ? [...new Set([...both[0], ...both[1]])] : null;
}
