// GET /api/v1/live?tournamentId=<id>: the matches being played, with their scores, and when the next
// one starts (`LiveState`, ADR-16). A page asks every quarter of a minute, only while a match is
// played or about to start. The rows are the schedule's cached ones, refreshed by the command that
// changes a match, and the CDN answers most of the visitors for ten seconds, so a watched match
// costs no database read of its own. A draft and an unknown tournament answer the same 404, which
// no cache keeps.

import { z } from 'zod';
import { liveOf } from '@/features/schedule';
import { getScheduleView } from '@/features/schedule/queries';
import { ID } from '@/features/site';
import { getTournamentShell } from '@/features/tournaments/queries';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from '@/platform/http';

// Read at request time: a build reads no database.
export const dynamic = 'force-dynamic';

const live = defineQueryRoute({
  name: 'schedule.live',
  input: z.object({ tournamentId: z.string().regex(ID) }),
  access: { kind: 'public', cdn: { sMaxAge: 10, staleWhileRevalidate: 0 } },
  async query({ input }) {
    const shell = await getTournamentShell(input.tournamentId);
    if (!shell || shell.status === 'draft') throw new NotFound('tournament', { id: input.tournamentId });
    return liveOf(await getScheduleView(shell));
  },
});

export const GET = (request: Request) => live.handle(request);
