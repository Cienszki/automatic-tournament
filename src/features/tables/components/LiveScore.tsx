'use client';

// A live match's score over the stored page: the one the live endpoint answered last (ADR-16), or
// the page's own until then.

import { useLive } from '@/features/site/frame';

/** `match`: the match's address (`LiveMatch.id`). */
export function LiveScore({ match, side, score }: { match: string; side: 0 | 1; score: number }) {
  return <>{useLive().matches.find((m) => m.id === match)?.teams[side].score ?? score}</>;
}
