// GET /api/platform/ops/probe?slug=<slug>: database reads timed from inside the server, never
// cached. The target of scripts/measure/concurrency.ts (does the connection pool hold under N
// concurrent uncached requests, and how long does a read take under that load?). Only the `ops`
// machine credential may call it; without PLATFORM_OPS_SECRET it answers 404.
//
// Three steps, each timed: one round trip (`select 1`), the slug lookup without the cache, and a
// tournament read of three statements in parallel through `scoped` (teams, current rosters,
// matches), the shape of a page's reads.

import { isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { opsActor } from '@/platform/auth/ops-credential';
import { matches, scoped, teamMembers, teams, type Db } from '@/platform/db';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from '@/platform/http/define-query-route';
import { findPublicTournamentId } from '@/platform/tenancy/lookups';

export interface ProbeResult {
  selectOneMs: number;
  slugLookupMs: number;
  tournamentReadMs: number;
  teams: number;
  members: number;
  matches: number;
}

const since = (start: number) => Math.round((performance.now() - start) * 10) / 10;

export async function probeDatabase(db: Db, slug: string): Promise<ProbeResult> {
  let start = performance.now();
  await db.execute(sql`select 1`);
  const selectOneMs = since(start);
  start = performance.now();
  const id = await findPublicTournamentId(db, slug);
  const slugLookupMs = since(start);
  if (!id) throw new NotFound('tournament', { slug });
  start = performance.now();
  const t = scoped(db, id);
  const [teamRows, memberRows, matchRows] = await Promise.all([
    t.select({ id: teams.id, name: teams.name }).from(teams),
    t.select({ teamId: teamMembers.teamId, nickname: teamMembers.nickname }).from(teamMembers, isNull(teamMembers.leftAt)),
    t.select({ id: matches.id, status: matches.status }).from(matches),
  ]);
  return {
    selectOneMs, slugLookupMs, tournamentReadMs: since(start),
    teams: teamRows.length, members: memberRows.length, matches: matchRows.length,
  };
}

export const databaseProbe = defineQueryRoute({
  name: 'ops.probe',
  input: z.object({ slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/) }).strict(),
  access: {
    kind: 'restricted',
    action: 'ops.probeDatabase',
    scope: () => ({ kind: 'platform' }),
    authenticate: (request) => opsActor()(request),
  },
  query: ({ input, db }) => probeDatabase(db, input.slug),
});
