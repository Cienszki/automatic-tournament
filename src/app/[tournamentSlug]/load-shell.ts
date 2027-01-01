// The tournament of a request, read once however many layouts, pages and metadata functions ask
// for it while one page renders (React's per-request cache). Null: unknown slug, or a draft.

import 'server-only';
import { notFound } from 'next/navigation';
import { cache, type ReactNode } from 'react';
import { getPublicTournamentShell } from '@/features/tournaments/queries';

export const loadShell = cache(getPublicTournamentShell);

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
