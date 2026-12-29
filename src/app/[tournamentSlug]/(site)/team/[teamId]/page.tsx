// A team by its id (`/team/<id>`): the old addresses' way to the readable one (`/teams/<team>`). The
// middleware sends every address with an old id here (src/features/site/domain/redirects.ts). A page
// kept between visits cannot answer them: Next writes the address of its first redirect twice.

import { notFound, redirect } from 'next/navigation';
import { loadReadable } from '../../teams/load';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; teamId: string }>; searchParams: Promise<{ noredirect?: string }> };

export default async function TeamById({ params, searchParams }: Props) {
  const { tournamentSlug, teamId } = await params;
  const href = await loadReadable(tournamentSlug, teamId);
  if (!href) notFound();
  redirect((await searchParams).noredirect === '1' ? `${href}?noredirect=1` : href);
}
