// POST /api/platform/ops/invalidate: invalidate a tournament's cached data, as a command would
// after a change. For the measuring scripts (scripts/measure) and for an operator after a fix made
// outside the platform (an import, a hand edit). Only the `ops` machine credential may call it
// (PLATFORM_OPS_SECRET; without it the endpoint answers 404); every call is audited.
//
//   body: { "slug": "pdl-s2" }                       the whole tournament and its slug lookup
//         { "slug": "pdl-s2", "change": "teams" }    what that kind of change makes stale
//         { "tournamentId": "HVwwRd87…" }            by id instead of slug

import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { opsActor } from '@/platform/auth/ops-credential';
import { tagsForChange, tagsForSlugChange, TOURNAMENT_CHANGES, type TournamentChange } from '@/platform/cache/changes';
import { tournaments, type Db } from '@/platform/db';
import { NotFound } from '@/platform/errors/app-errors';
import { defineCommand } from '@/platform/http/define-command';
import { findTournamentBySlug } from '@/platform/tenancy/lookups';

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const CHANGES = TOURNAMENT_CHANGES as [TournamentChange, ...TournamentChange[]];

export const invalidateInput = z.object({
  slug: z.string().regex(SLUG).optional(),
  tournamentId: z.string().regex(ID).optional(),
  change: z.enum(CHANGES).default('everything'),
}).strict().refine((input) => (input.slug === undefined) !== (input.tournamentId === undefined), {
  path: ['slug'], params: { reason: 'slug_or_tournament_id' },
});

export interface InvalidationResult {
  tournamentId: string;
  change: TournamentChange;
  tags: string[];
  at: string;
}

async function tournamentSlug(tx: Db, tournamentId: string): Promise<string> {
  const [row] = await tx.select({ slug: tournaments.slug }).from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!row) throw new NotFound('tournament', { id: tournamentId });
  return row.slug;
}

export const invalidateTournamentCache = defineCommand({
  name: 'cache.invalidate',
  action: 'cache.invalidate',
  input: invalidateInput,
  authenticate: (request) => opsActor()(request),
  async scope(input, tx) {
    if (input.tournamentId) return { kind: 'tournament', tournamentId: input.tournamentId };
    const found = await findTournamentBySlug(tx, input.slug ?? '');
    if (!found) throw new NotFound('tournament', { slug: input.slug ?? '' });
    return { kind: 'tournament', tournamentId: found.id };
  },
  async handler({ tx, input, authorization }) {
    const tournamentId = authorization.tournamentId ?? '';
    const tagList = input.change === 'everything'
      ? tagsForSlugChange(tournamentId, input.slug ?? await tournamentSlug(tx, tournamentId))
      : tagsForChange(tournamentId, input.change);
    const result: InvalidationResult = { tournamentId, change: input.change, tags: tagList, at: new Date().toISOString() };
    return {
      result,
      audit: { targetKind: 'tournament', targetId: tournamentId, data: { change: input.change, tags: tagList } },
      invalidate: tagList,
    };
  },
});
