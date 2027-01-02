// GET /api/v1/stats/section?tournament=<slug>&v=<version>: what the pages of Statystyki share (the
// season's people, teams and heroes by id, the letters' widths), for a visitor who comes to them from
// another place of the site; whoever opens one of them first has it in the page
// (src/features/stats/components/section-data.tsx). The version is the content's own, so a browser keeps
// this answer for good, and a CDN for five minutes. A page made before the newest change asks for an older
// version: it gets today's, which no cache keeps under that name. A draft answers like an unknown tournament.

import { loadStats, sectionOf } from '@/app/[tournamentSlug]/(site)/stats/load';
import { sectionVersion } from '@/features/stats/section';
import { publicJson, VERSIONED } from '@/platform/http';

// Read at request time: a build reads no database.
export const dynamic = 'force-dynamic';

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const NOT_KEPT = { headers: { 'Cache-Control': 'no-store' } };

export async function GET(request: Request): Promise<Response> {
  const asked = new URL(request.url).searchParams;
  const slug = asked.get('tournament') ?? '';
  const data = SLUG.test(slug) ? await loadStats(slug) : null;
  if (!data) return Response.json({ error: 'tournament not found' }, { status: 404, ...NOT_KEPT });
  const section = sectionOf(data);
  return asked.get('v') === sectionVersion(section) ? publicJson(request, section, VERSIONED) : Response.json(section, NOT_KEPT);
}
