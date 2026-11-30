// The tenancy lookups kept in the data cache, for pages and public routes. A lookup that finds
// nothing is not stored (`cacheNull: false`): each made-up slug or hostname a crawler tries would
// otherwise stay in the cache for good.

import { cachedQuery, tags } from '@/platform/cache';
import { getDb } from '@/platform/db';
import { findPublicTournamentByHost, findPublicTournamentId, normalizeHostname, type TournamentRef } from './lookups';

/** The id of the public tournament at this slug, or null. Invalidated by `tags.slug(slug)`. */
export const resolveTournamentSlug = cachedQuery(
  (slug: string) => findPublicTournamentId(getDb(), slug),
  { name: 'tournaments.by_slug', tags: (slug) => [tags.slug(slug)], cacheNull: false },
);

/** The public tournament at this slug, or null. Built on the cached slug lookup; no entry of its own. */
export async function getTournamentBySlug(slug: string): Promise<TournamentRef | null> {
  const id = await resolveTournamentSlug(slug);
  return id ? { id, slug } : null;
}

const resolveHost = cachedQuery(
  (hostname: string) => findPublicTournamentByHost(getDb(), hostname),
  { name: 'tenancy.by_host', tags: (hostname) => [tags.host(hostname)], cacheNull: false },
);

/**
 * The public tournament an organizer's own domain serves, from the request's Host header; null for
 * the platform's own addresses, an unverified domain, a draft, or an organization's domain
 * (organization pages come later). Invalidated by `tags.host(hostname)`.
 */
export async function getTournamentByHost(host: string): Promise<TournamentRef | null> {
  const hostname = normalizeHostname(host);
  return hostname ? resolveHost(hostname) : null;
}
