// GET /api/v1/me/places?tournamentId=<id>: the signed-in visitor's own places in a tournament, which
// the frame asks for after the page is shown (never in its HTML): their team (captain, or on its
// roster through their linked Steam account) for Moja drużyna, whether they cast it (Kącik castera),
// whether they run it (Panel organizatora), and their Steam account. Answered per request; no cache
// keeps it. A guest is refused before the database is touched.

import { z } from 'zod';
import { ID } from '@/features/site';
import { readVisitorPlaces } from '@/features/site/queries';
import { defineQueryRoute } from '@/platform/http';

export const dynamic = 'force-dynamic';

const visitorPlaces = defineQueryRoute({
  name: 'site.visitorPlaces',
  input: z.object({ tournamentId: z.string().regex(ID) }),
  access: { kind: 'restricted', action: 'site.viewOwnPlaces', scope: (input) => ({ kind: 'tournament', tournamentId: input.tournamentId }) },
  async query({ input, actor, db }) {
    if (actor.kind !== 'user') return { team: null, caster: false, staff: false, steamId: null };
    return readVisitorPlaces(db, input.tournamentId, actor.userId);
  },
});

export const GET = (request: Request) => visitorPlaces.handle(request);
