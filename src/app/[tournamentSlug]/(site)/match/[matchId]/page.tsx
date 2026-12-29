// A match by its id (`/match/<id>`): the old addresses' way to the readable one (`/matches/<slug>`),
// as ../../team is for a team. A match keeps its slug for good, so the answer is a permanent one.

import { notFound, permanentRedirect } from 'next/navigation';
import { loadMatchAddress } from '../../matches/load';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; matchId: string }>; searchParams: Promise<{ noredirect?: string }> };

export default async function MatchById({ params, searchParams }: Props) {
  const { tournamentSlug, matchId } = await params;
  const href = await loadMatchAddress(tournamentSlug, matchId);
  if (!href) notFound();
  permanentRedirect((await searchParams).noredirect === '1' ? `${href}?noredirect=1` : href);
}
