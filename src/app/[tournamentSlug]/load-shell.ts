// The tournament of a request, read once however many layouts, pages and metadata functions ask
// for it while one page renders (React's per-request cache). Null: unknown slug, or a draft.

import 'server-only';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache, type ReactNode } from 'react';
import { getPublicTournamentShell, isSlugTaken } from '@/features/tournaments/queries';
import { countMadeUp } from '@/platform/http';

export const loadShell = cache(getPublicTournamentShell);

/**
 * Counts one made-up address, however many parts of the page ask, where the answer is stored: a page made to
 * be stored gets no headers (Next's `force-static`), and one made for its visitor has at least the host's.
 */
const counted = cache(async () => {
  if (![...(await headers()).keys()].length) await countMadeUp();
});

/** Counts an address of a tournament there is not. The answers of a draft go with its own tags. */
export async function countNoTournament(slug: string): Promise<void> {
  if (!(await isSlugTaken(slug))) await counted();
}

/** In place of `notFound()` where the tournament itself is missing. */
export async function noTournament(slug: string): Promise<never> {
  await countNoTournament(slug);
  notFound();
}

/** Counts an address that names nothing in a tournament there is. The layout counts a made-up tournament. */
export async function countUnknown(slug: string): Promise<void> {
  if (await loadShell(slug)) await counted();
}

/** In place of `notFound()` in a page whose address holds a name: `if (!found) return nothingHere(slug);` */
export async function nothingHere(slug: string): Promise<never> {
  await countUnknown(slug);
  notFound();
}

/**
 * The layout of an old page of something the organizer switches on: a 404 where it is off, which leaves no trace
 * (NAVIGATION.md section 3), as `(site)/prizes` does. The old pages draw without asking. Each page's package takes the check
 * into its own loader: WP-40 (cards), WP-87 (pickem), WP-88 (fantasy).
 */
export const onlyWith = (feature: 'cards' | 'pickem' | 'fantasy') =>
  async function FeatureLayout({ children, params }: { children: ReactNode; params: Promise<{ tournamentSlug: string }> }) {
    const shell = await loadShell((await params).tournamentSlug);
    if (!shell?.features[feature].enabled) notFound();
    return children;
  };
