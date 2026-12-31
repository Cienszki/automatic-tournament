// GET /api/v1/search?tournamentId=<id>: a tournament's search index (NAVIGATION.md section 5), which
// the frame loads the first time a visitor opens search: its places, teams and players, matches,
// steps and groups, stats pages and rules sections, in words. The rows are a cached query (refreshed
// when the teams, matches or content change); the answer is kept by the CDN for five minutes. A
// draft and an unknown tournament answer the same 404, which no cache keeps.

import { getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { getPrizesPlace } from '@/features/content/queries';
import { scheduleToFind } from '@/features/schedule';
import { getScheduleView } from '@/features/schedule/queries';
import { buildSearchIndex, ID } from '@/features/site';
import { getSearchRows } from '@/features/site/queries';
import { searchSourceOf, type Translate } from '@/features/site/search-source';
import { shapeOf, tablesPlaces } from '@/features/tables';
import { getTournamentShell } from '@/features/tournaments/queries';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from '@/platform/http';

// Read at request time: a build reads no database.
export const dynamic = 'force-dynamic';

const searchIndex = defineQueryRoute({
  name: 'site.searchIndex',
  input: z.object({ tournamentId: z.string().regex(ID) }),
  access: { kind: 'public', cdn: { sMaxAge: 300, staleWhileRevalidate: 600 } },
  async query({ input }) {
    const shell = await getTournamentShell(input.tournamentId);
    if (!shell || shell.status === 'draft') throw new NotFound('tournament', { id: input.tournamentId });
    const words = (namespace: 'site' | 'schedule' | 'rounds') => getTranslations({ locale: shell.locale, namespace });
    const [rows, view, prizes, t, schedule, rounds] = await Promise.all([getSearchRows(shell.id), getScheduleView(shell), getPrizesPlace(shell), words('site'), words('schedule'), words('rounds')]);
    const { features } = shell;
    const slugs = new Map(view.season.groups.map((g) => [g.id, g.slug]));
    return buildSearchIndex(searchSourceOf(rows, {
      format: shell.formatPreset, schedule: scheduleToFind(view, { t: schedule as Translate, r: rounds as Translate }),
      features: { pickem: features.pickem.enabled, fantasy: features.fantasy.enabled, cards: features.cards.enabled }, prizes: prizes === 'page',
      tables: tablesPlaces(shapeOf(shell.stages)), groupSlug: (id) => slugs.get(id) ?? id,
    }, t as Translate));
  },
});

export const GET = (request: Request) => searchIndex.handle(request);
