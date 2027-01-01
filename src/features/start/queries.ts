// Reads of Start that no other feature has yet (server only): whom people pick to win. The function that
// takes the database handle runs on PGlite in tests; the page calls the cached one.

import 'server-only';
import { count, sql } from 'drizzle-orm';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, pickemPicks, scoped, type Db } from '@/platform/db';
import type { WinnerPicks } from './domain/games';

export const PICKS_READS = 1;

const { predictions } = pickemPicks;

/**
 * The team one answer puts first: the first of its first place, or the one with the most points (the older
 * kind), of equal ones the first by id. Null when it names none, or has a shape nobody knows.
 */
const winner = sql<string | null>`case ${predictions}->>'kind'
  when 'placement-baskets' then ${predictions} #>> '{baskets,place_1,0}'
  when 'team-scores' then (
    select s.key from jsonb_each(case when jsonb_typeof(${predictions}->'scores') = 'object' then ${predictions}->'scores' else '{}'::jsonb end) s
    where jsonb_typeof(s.value) = 'number' order by (s.value)::numeric desc, s.key collate "C" limit 1
  ) end`;

/** How many people chose each team as the winner, counted by the database: nobody's answer leaves it. */
export async function readWinnerPicks(db: Db, tournamentId: string): Promise<WinnerPicks> {
  const rows = (await scoped(db, tournamentId).select({ team: winner, n: count() }).from(pickemPicks).groupBy(winner)).filter((r) => r.team);
  return { total: rows.reduce((sum, r) => sum + r.n, 0), byTeam: Object.fromEntries(rows.map((r) => [r.team, r.n])) };
}

/** `content`: Pick'em's own command invalidates it when its tool is built (WP-16b). */
export const getWinnerPicks = cachedQuery(
  (tournamentId: string) => readWinnerPicks(getDb(), tournamentId),
  { name: 'start.winner-picks', tags: (tournamentId) => tournamentTags(tournamentId, 'content') },
);
