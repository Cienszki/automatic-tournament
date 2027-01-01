// GET /api/v1/start/team?tournamentId=<id>&teamId=<id>: a member's own part of Start (their five with the
// hero each plays most, the team's place and form). Asked for after the page is shown,
// when the browser knows whose team it is; every part of it is on the team's public page, so the answer is one for all and
// the CDN keeps it a minute. A draft, an unknown tournament and a team of another one answer the same 404.

import { z } from 'zod';
import { loadMember } from '@/app/[tournamentSlug]/(site)/load';
import { ID } from '@/features/site';
import { getTournamentShell } from '@/features/tournaments/queries';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from '@/platform/http';

// Read at request time: a build reads no database.
export const dynamic = 'force-dynamic';

const team = defineQueryRoute({
  name: 'start.team',
  input: z.object({ tournamentId: z.string().regex(ID), teamId: z.string().regex(ID) }),
  access: { kind: 'public', cdn: { sMaxAge: 60, staleWhileRevalidate: 60 } },
  async query({ input }) {
    const shell = await getTournamentShell(input.tournamentId);
    const member = shell && shell.status !== 'draft' ? await loadMember(shell.slug, input.teamId) : null;
    if (!member) throw new NotFound('team', { id: input.teamId });
    return member;
  },
});

export const GET = (request: Request) => team.handle(request);
