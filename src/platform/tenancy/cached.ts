// The tenancy lookups kept in the data cache, for pages and public routes, in two steps:
//
//   1. slug or hostname -> tournament id, whatever the tournament's status. Tagged by the slug or
//      the hostname: it changes only when a slug is renamed or a domain is added or removed.
//   2. tournament id -> its slug and whether it is public. Tagged with the tournament
//      (`tournamentTags(id, 'core')`), so the command that unpublishes a tournament, which
//      invalidates `tags.tournament(id)` (`tagsForChange(id, 'status')`), takes it down at once.
//
// A single cached "public id by slug" would not do: unpublishing invalidates the tournament's tags,
// not every slug and hostname that leads to it, so the old answer would stay public.
// A lookup that finds nothing is not stored (`cacheNull: false`): each made-up slug or hostname a
// crawler tries would otherwise stay in the cache for good.

import { cachedQuery as nextCachedQuery, tags, tournamentTags } from '@/platform/cache';
import { getDb as appDb, type Db } from '@/platform/db';
import {
  findTournamentIdByHost, findTournamentIdBySlug, normalizeHostname, readTournamentState, type TournamentRef,
} from './lookups';

/** Builds the cached lookups on a given cache and database; tests pass a fake cache. */
export function createTenancy(cachedQuery: typeof nextCachedQuery, getDb: () => Db = appDb) {
  const slugToId = cachedQuery(
    (slug: string) => findTournamentIdBySlug(getDb(), slug),
    { name: 'tenancy.slug_to_id', tags: (slug) => [tags.slug(slug)], cacheNull: false },
  );
  const hostToId = cachedQuery(
    (hostname: string) => findTournamentIdByHost(getDb(), hostname),
    { name: 'tenancy.host_to_id', tags: (hostname) => [tags.host(hostname)], cacheNull: false },
  );
  const state = cachedQuery(
    (tournamentId: string) => readTournamentState(getDb(), tournamentId),
    { name: 'tenancy.state', tags: (tournamentId) => tournamentTags(tournamentId, 'core'), cacheNull: false },
  );

  async function publicRef(id: string | null): Promise<TournamentRef | null> {
    if (!id) return null;
    const found = await state(id);
    return found?.isPublic ? { id: found.id, slug: found.slug } : null;
  }

  /** The public tournament at this slug, or null (unknown, or a draft). */
  const getTournamentBySlug = async (slug: string): Promise<TournamentRef | null> => publicRef(await slugToId(slug));

  return {
    getTournamentBySlug,
    /**
     * The id of the tournament at this slug whatever its status, or null; cached by the slug. For a
     * caller that reads the tournament's own row next (tagged with the tournament) and checks the
     * status there itself, as the page shell does: one statement fewer than getTournamentBySlug.
     */
    getTournamentIdBySlug: (slug: string): Promise<string | null> => slugToId(slug),
    /** The id of the public tournament at this slug, or null. */
    resolveTournamentSlug: async (slug: string): Promise<string | null> => (await getTournamentBySlug(slug))?.id ?? null,
    /**
     * The public tournament an organizer's own domain serves, from the request's Host header; null
     * for the platform's own addresses, an unverified domain, a draft, or an organization's domain
     * (organization pages come later).
     */
    getTournamentByHost: async (host: string): Promise<TournamentRef | null> => {
      const hostname = normalizeHostname(host);
      return hostname ? publicRef(await hostToId(hostname)) : null;
    },
  };
}

export const { getTournamentBySlug, getTournamentIdBySlug, getTournamentByHost, resolveTournamentSlug } = createTenancy(nextCachedQuery);
