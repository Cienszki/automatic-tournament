// The tournament of a request, read once however many layouts, pages and metadata functions ask
// for it while one page renders (React's per-request cache). Null: unknown slug, or a draft.

import 'server-only';
import { notFound } from 'next/navigation';
import { cache, type ReactNode } from 'react';
import { getPublicTournamentShell } from '@/features/tournaments/queries';
import { countMadeUp } from '@/platform/http';

/** A page asks from its metadata, its layouts and itself; that is one made-up address. */
const madeUp = cache(() => countMadeUp());

export const loadShell = cache(async (slug: string) => {
  const shell = await getPublicTournamentShell(slug);
  // Every page of a made-up tournament ends here; its 404 is stored, so it is counted.
  if (!shell) await madeUp();
  return shell;
});

/** In place of `notFound()` in a page whose address holds a name: `if (!found) return nothingHere();` */
export async function nothingHere(): Promise<never> {
  await madeUp();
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
