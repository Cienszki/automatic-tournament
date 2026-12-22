// A match's address, opened from a link (the sheet over its step of Terminarz, WP-09c). Until WP-09c
// fills it, the address sends the visitor to Terminarz with a temporary redirect that nothing stores.

import { notFound, redirect } from 'next/navigation';
import { matchHref } from '../match-address';

// Answered per request, so that no cache keeps the redirect or the 404 of a made-up match.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; matchId: string }> };

export default async function MatchPage({ params }: Props) {
  const { tournamentSlug, matchId } = await params;
  const href = await matchHref(tournamentSlug, matchId);
  if (!href) notFound();
  redirect(href);
}
