// Which tournament a request is for: by the slug in the path, or by an organizer's own hostname
// (ADR-05, ADR-08). Unique indexes answer both (`tournaments_slug_unique`, the `domains` primary
// key), so each lookup is one statement. These take the database handle; pages use the cached
// reads in ./cached.ts.

import { and, eq, ne } from 'drizzle-orm';
import { domains, tournaments, type Db } from '@/platform/db';

export interface TournamentRef {
  id: string;
  slug: string;
}

const HOSTNAME = /^[a-z0-9](?:[a-z0-9.-]{0,198}[a-z0-9])?$/;

/**
 * A Host header as the `domains` table stores it: lower case, without a port or a trailing dot.
 * Null for anything that cannot be a hostname, so it is never looked up.
 */
export function normalizeHostname(host: string): string | null {
  const name = host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return HOSTNAME.test(name) ? name : null;
}

/** The id of the public tournament at this slug, or null. Drafts are not public (WP-08 adds preview access). */
export async function findPublicTournamentId(db: Db, slug: string): Promise<string | null> {
  const [row] = await db
    .select({ id: tournaments.id })
    .from(tournaments)
    .where(and(eq(tournaments.slug, slug), ne(tournaments.status, 'draft')))
    .limit(1);
  return row?.id ?? null;
}

/** The tournament at this slug whatever its status, drafts included: for commands, never for pages. */
export async function findTournamentBySlug(db: Db, slug: string): Promise<TournamentRef | null> {
  const [row] = await db
    .select({ id: tournaments.id, slug: tournaments.slug })
    .from(tournaments)
    .where(eq(tournaments.slug, slug))
    .limit(1);
  return row ?? null;
}

/** The public tournament an organizer's verified domain serves, or null. */
export async function findPublicTournamentByHost(db: Db, hostname: string): Promise<TournamentRef | null> {
  const [row] = await db
    .select({ id: tournaments.id, slug: tournaments.slug })
    .from(domains)
    .innerJoin(tournaments, eq(tournaments.id, domains.tournamentId))
    .where(and(eq(domains.hostname, hostname), eq(domains.status, 'verified'), ne(tournaments.status, 'draft')))
    .limit(1);
  return row ?? null;
}
