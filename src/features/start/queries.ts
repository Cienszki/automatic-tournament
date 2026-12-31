// Reads of Start that no other feature has yet (server only): whom people pick to win. The function that
// takes the database handle runs on PGlite in tests; the page calls the cached one.

import 'server-only';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, pickemPicks, scoped, type Db } from '@/platform/db';
import { pickemPredictionsSchema } from '@/platform/db/schema/json';
import { winnerPicks, type WinnerPicks } from './domain/games';

export const PICKS_READS = 1;

/** How many people chose each team as the winner. Nobody is named, and an answer of a shape nobody knows is left out. */
export async function readWinnerPicks(db: Db, tournamentId: string): Promise<WinnerPicks> {
  const rows = await scoped(db, tournamentId).select({ predictions: pickemPicks.predictions }).from(pickemPicks);
  return winnerPicks(rows.flatMap((row) => pickemPredictionsSchema.safeParse(row.predictions).data ?? []));
}

/** `content`: Pick'em's own command invalidates it when its tool is built (WP-16b). */
export const getWinnerPicks = cachedQuery(
  (tournamentId: string) => readWinnerPicks(getDb(), tournamentId),
  { name: 'start.winner-picks', tags: (tournamentId) => tournamentTags(tournamentId, 'content') },
);
