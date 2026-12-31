// The one bundle a page of the prototype is built from (server only): the tournament's shell and
// dataset through the platform's cached queries, the rest through the prototype's own (queries.ts).

import 'server-only';
import { cache } from 'react';
import { toTournamentConfig } from '@/features/tournaments';
import { getPublicTournamentShell } from '@/features/tournaments/queries';
import { getCachedDataset } from '@/features/stats/queries';
import { readContent, readEditions, readMatches, readPeople, readStructure } from './queries';
import { TOURNAMENTS, type Bundle, type TournamentSlug } from './types';

/**
 * Letnia's team logos are gone from the upload bucket (every one answers 404): without an address
 * the crests show the team's letters and the browser asks for nothing.
 */
const NO_LOGOS: readonly TournamentSlug[] = ['letnia'];

/** Letnia's own heading font is gone, so it fell back to the default one. It takes PDL's (owner, 2026-12-31), as the importer now writes. */
const OXANIUM = { header: 'local-oxanium-extrabold', body: 'local-oxanium', text: 'local-oxanium' };

export const loadBundle = cache(async (slug: TournamentSlug) => {
  const stored = await getPublicTournamentShell(slug);
  if (!stored) return null;
  const shell = slug === 'letnia' ? { ...stored, theme: { ...stored.theme, fonts: { ...stored.theme.fonts, ...OXANIUM } } } : stored;
  const { pairings, ...structure } = await readStructure(shell.id);
  const [people, matches, content, editions, dataset] = [
    await readPeople(shell.id), await readMatches(shell.id, pairings), await readContent(shell.id), await readEditions(TOURNAMENTS), await getCachedDataset(shell.id),
  ];
  const logos = !NO_LOGOS.includes(slug);
  const bundle: Bundle = {
    slug, id: shell.id, config: toTournamentConfig(shell), timeZone: shell.timeZone, ...structure, ...people, matches, ...content, editions,
    teams: logos ? people.teams : people.teams.map((x) => ({ ...x, logoUrl: null })),
    dataset: JSON.stringify(dataset && !logos ? { ...dataset, teams: dataset.teams.map((x) => ({ ...x, logoUrl: undefined })) } : dataset),
  };
  return { shell, bundle };
});
