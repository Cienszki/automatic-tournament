// GET /api/v1/matches/detail?tournamentId=<id>&matchId=<id>: what the match dialog shows (games and
// their players, rosters, stand-ins, draft penalties, casters), read when a visitor opens it. Kept in
// the server's data cache until the match, teams or stats of the tournament change, and by the CDN
// for a minute and no longer, because a match may be live. A draft, an unknown tournament and a match of another
// tournament all answer the same 404, which no cache keeps.

import { z } from 'zod';
import { getMatchDetail } from '@/features/schedule/queries';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from '@/platform/http';

// Read at request time: a build reads no database.
export const dynamic = 'force-dynamic';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

const matchDetail = defineQueryRoute({
  name: 'schedule.matchDetail',
  input: z.object({ tournamentId: id, matchId: id }),
  access: { kind: 'public', cdn: { sMaxAge: 60, staleWhileRevalidate: 0 } },
  async query({ input }) {
    const detail = await getMatchDetail(input.tournamentId, input.matchId);
    if (!detail) throw new NotFound('match', { id: input.matchId });
    return detail;
  },
});

export const GET = (request: Request) => matchDetail.handle(request);
