// A match opened from a page of the frame: the sheet over that page (an intercepting route in the
// `sheet` slot, NAVIGATION.md section 11). WP-09c draws the sheet; until then it sends the visitor
// where the match's own address does.

import { notFound, redirect } from 'next/navigation';
import { matchHref } from '../../../matches/match-address';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; matchId: string }> };

export default async function MatchSheet({ params }: Props) {
  const { tournamentSlug, matchId } = await params;
  const href = await matchHref(tournamentSlug, matchId);
  if (!href) notFound();
  redirect(href);
}
