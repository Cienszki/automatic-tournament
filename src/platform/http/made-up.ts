// An address that names nothing (`/no-such-tournament`, `/pdl-s2/teams/nobody`) answers 404, and Next
// 15.5 stores that answer like a page: nothing in the framework lets a static route skip storing one
// render (docs/overhaul/spikes/WP-11.md, "Made-up addresses"). Each new made-up address is thus a write
// to the store, and the free plan pauses the site when a month's writes are used up. So they are
// counted, all server instances together: past MADE_UP_PER_HOUR the page fails instead, because a
// failure is the one answer that is never stored. Addresses that exist are never touched by this,
// and neither are made-up ones that are stored already. The pages call it through load-shell.ts.

import 'server-only';
import { getDb, type Db } from '@/platform/db';
import { reportError } from '@/platform/errors';
import { countRequest } from './rate-limit';

/** 72,000 a month at most. A 404 takes two to four of the 200,000 writes that Vercel's free plan includes. */
export const MADE_UP_PER_HOUR = 100;
const HOUR = 60 * 60_000;
const NAME = 'TooManyMadeUpAddresses';

/** Counts one; throws when the hour's are used up. Without the database nothing is counted. */
export async function countMadeUp(db: () => Db = getDb): Promise<void> {
  const counted = await Promise.resolve().then(() => countRequest(db(), 'made-up-addresses', HOUR)).catch(() => null);
  if (!counted || counted.count <= MADE_UP_PER_HOUR) return;
  const error = new Error(`More than ${MADE_UP_PER_HOUR} made-up addresses in an hour: their 404s are not stored any more`);
  error.name = NAME;
  // Once an hour, not once for every address.
  if (counted.count === MADE_UP_PER_HOUR + 1) reportError(error);
  throw error;
}

/** Whether an error is this limit at work, which has been reported already. */
export const isMadeUpLimit = (error: unknown): boolean => error instanceof Error && error.name === NAME;
