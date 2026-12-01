// The tournament of a request, read once however many layouts, pages and metadata functions ask
// for it while one page renders (React's per-request cache). Null: unknown slug, or a draft.
//
// A miss opts the render out of the cache (`connection()`), so the 404 it ends in is rendered for
// that request only: otherwise every made-up slug a crawler tries would become a stored page, an
// ISR write each. A tournament's own pages stay static.

import 'server-only';
import { connection } from 'next/server';
import { cache } from 'react';
import { getPublicTournamentShell } from '@/features/tournaments/queries';

export const loadShell = cache(async (slug: string) => {
  const shell = await getPublicTournamentShell(slug);
  if (!shell) await connection();
  return shell;
});
