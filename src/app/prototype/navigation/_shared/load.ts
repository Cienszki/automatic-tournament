// The one bundle a page of the prototype is built from (server only): the tournament's shell and
// dataset through the platform's cached queries, the rest through the prototype's own (queries.ts).

import 'server-only';
import { cache } from 'react';
import { toTournamentConfig } from '@/features/tournaments';
import { getPublicTournamentShell } from '@/features/tournaments/queries';
import { getCachedDataset } from '@/features/stats/queries';
import { readContent, readEditions, readMatches, readPeople, readStructure } from './queries';
import { TOURNAMENTS, type Bundle, type TournamentSlug } from './types';

export const loadBundle = cache(async (slug: TournamentSlug) => {
  const shell = await getPublicTournamentShell(slug);
  if (!shell) return null;
  const { pairings, ...structure } = await readStructure(shell.id);
  const [people, matches, content, editions, dataset] = [
    await readPeople(shell.id), await readMatches(shell.id, pairings), await readContent(shell.id), await readEditions(TOURNAMENTS), await getCachedDataset(shell.id),
  ];
  const bundle: Bundle = {
    slug, id: shell.id, config: toTournamentConfig(shell), timeZone: shell.timeZone, ...structure, ...people, matches, ...content, editions,
    dataset: JSON.stringify(dataset),
  };
  return { shell, bundle };
});
