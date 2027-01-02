// Reads about tournaments as a whole (server only).

import 'server-only';
import { and, asc, desc, eq, isNotNull, lt, ne, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, tournaments, type Db } from '@/platform/db';
import { getTournamentIdBySlug } from '@/platform/tenancy';
import type { Theme } from '@/platform/db/schema/json';
import type { ShellStage, TournamentShellRow } from './domain/legacy-config';
import type { ListedTournament } from './domain/sitemap';

// The slug lookup moved to the kernel (platform/tenancy), which every feature may use; these names
// stay so that existing callers keep working.
export { findPublicTournamentId, resolveTournamentSlug } from '@/platform/tenancy';

/** The slug rule of app.tournaments; anything else cannot be a tournament and is not looked up. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;

/**
 * Every tournament that is not a draft, by slug: what the sitemap lists. A statement across
 * tournaments on purpose; it reads one narrow row and the few stages of each.
 */
export async function listListedTournaments(db: Db = getDb()): Promise<(ListedTournament & { stages: Pick<ShellStage, 'kind' | 'settings'>[] })[]> {
  return db
    .select({
      slug: tournaments.slug, formatPreset: tournaments.formatPreset, status: tournaments.status, updatedAt: tournaments.updatedAt, stages: stagesJson,
      prizesEnabled: sql<boolean>`coalesce((${tournaments.features}->'prizes'->>'enabled')::boolean, false)`,
    })
    .from(tournaments)
    .where(ne(tournaments.status, 'draft'))
    .orderBy(asc(tournaments.slug));
}

/** The most earlier editions a page looks back on: each costs the read of its whole season. */
export const EDITIONS = 6;

/** The ids of the organizer's tournaments that began before this one, the newest first and at most `EDITIONS`. A statement across tournaments on purpose, inside one organization. */
export async function listEarlierEditions(db: Db, tournamentId: string): Promise<string[]> {
  const own = alias(tournaments, 'own');
  const rows = await db
    .select({ id: tournaments.id })
    .from(tournaments)
    .innerJoin(own, and(eq(own.id, tournamentId), eq(own.organizationId, tournaments.organizationId)))
    .where(and(ne(tournaments.id, tournamentId), ne(tournaments.status, 'draft'), isNotNull(tournaments.startsAt), lt(tournaments.startsAt, sql`coalesce(${own.startsAt}, 'infinity'::timestamptz)`)))
    .orderBy(desc(tournaments.startsAt), asc(tournaments.slug))
    .limit(EDITIONS);
  return rows.map((r) => r.id);
}

/**
 * The earlier editions, kept with this tournament's `core` tag. Only ids, so that an edition's name,
 * address and status come from its own shell, which carries its own tags. An older edition that is
 * published or given a start later joins when this tournament itself changes next.
 */
export const getEarlierEditions = cachedQuery(
  (tournamentId: string) => listEarlierEditions(getDb(), tournamentId),
  { name: 'tournaments.earlier_editions', tags: (tournamentId) => tournamentTags(tournamentId, 'core') },
);

/** What every page of a tournament shows around its content. */
export interface TournamentFrame {
  id: string;
  slug: string;
  name: string;
  status: string;
  locale: string;
  theme: Theme;
}

const target = alias(tournaments, 'redirect_target');
const iso = (d: Date | null) => (d ? d.toISOString() : null);

// The stages and their groups as JSON inside the tournament's own statement, so the shell is one
// statement. The Swiss rounds and the tie decisions are left out: they can be large, and the shell
// does not show them.
// The id with its table's name: in a statement of one table the builder leaves it out, and the inner
// select would take its own.
const ownId = sql.raw('"app"."tournaments"."id"');
const stagesJson = sql<ShellStage[]>`coalesce((
  select json_agg(json_build_object(
    'id', s.id, 'kind', s.kind, 'defaultBestOf', s.default_best_of, 'settings', s.settings,
    'state', s.state - 'rounds' - 'tieDecisions',
    'groups', coalesce((
      select json_agg(json_build_object('id', g.id, 'name', g.name, 'tier', g.tier, 'color', g.color) order by g.position)
      from app.groups g where g.tournament_id = s.tournament_id and g.stage_id = s.id
    ), '[]'::json)
  ) order by s.position)
  from app.stages s where s.tournament_id = ${ownId}
), '[]'::json)`;

/**
 * Everything a tournament's pages show around their content and the old pages read through
 * `useTournament()`, in one statement: the tournament, the slug it redirects to, its stages and
 * groups. Null when there is no such tournament; a draft is returned (pages check the status).
 */
export async function getTournamentShellRow(db: Db, tournamentId: string): Promise<TournamentShellRow | null> {
  const [row] = await db
    .select({
      id: tournaments.id, organizationId: tournaments.organizationId, slug: tournaments.slug, name: tournaments.name,
      shortName: tournaments.shortName, description: tournaments.description, formatPreset: tournaments.formatPreset,
      status: tournaments.status, visibility: tournaments.visibility, locale: tournaments.locale, timeZone: tournaments.timeZone,
      leagueId: tournaments.leagueId, startsAt: tournaments.startsAt, endsAt: tournaments.endsAt, redirectToSlug: target.slug,
      theme: tournaments.theme, presentation: tournaments.presentation, settings: tournaments.settings, features: tournaments.features,
      createdAt: tournaments.createdAt, updatedAt: tournaments.updatedAt, stages: stagesJson,
    })
    .from(tournaments)
    .leftJoin(target, eq(target.id, tournaments.redirectToTournamentId))
    .where(eq(tournaments.id, tournamentId))
    .limit(1);
  if (!row) return null;
  return {
    ...row,
    startsAt: iso(row.startsAt), endsAt: iso(row.endsAt), createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

/** The shell, cached with the tournament's `core` tag: a theme, status or format change refreshes it. */
export const getTournamentShell = cachedQuery(
  (tournamentId: string) => getTournamentShellRow(getDb(), tournamentId),
  { name: 'tournaments.shell', tags: (tournamentId) => tournamentTags(tournamentId, 'core'), cacheNull: false },
);

export const frameOf = (shell: TournamentShellRow): TournamentFrame => ({
  id: shell.id, slug: shell.slug, name: shell.name, status: shell.status, locale: shell.locale, theme: shell.theme,
});

/**
 * The shell of the public tournament at this slug, or null: unknown, not a slug, a draft, or a slug
 * the tournament no longer has. The slug becomes an id through platform/tenancy (cached by the
 * slug); whether the tournament is public is decided here, on the shell, which is tagged with the
 * tournament, so unpublishing it (`tagsForChange(id, 'status')`) takes every page down at once.
 * Statements on a cache miss: the slug lookup (only when the slug itself is not cached) and the shell.
 */
export async function getPublicTournamentShell(slug: string): Promise<TournamentShellRow | null> {
  if (!SLUG.test(slug)) return null;
  const id = await getTournamentIdBySlug(slug);
  if (!id) return null;
  const shell = await getTournamentShell(id);
  return shell && shell.status !== 'draft' && shell.slug === slug ? shell : null;
}

/** Whether a tournament has this slug, a draft too: for a caller that must tell a draft from nothing, and says neither. */
export const isSlugTaken = async (slug: string): Promise<boolean> => SLUG.test(slug) && (await getTournamentIdBySlug(slug)) !== null;
