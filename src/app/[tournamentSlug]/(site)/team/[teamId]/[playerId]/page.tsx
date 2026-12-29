// A player by their team's id and their own (`/team/<id>/<id>`): see ../page.tsx.

import { notFound, redirect } from 'next/navigation';
import { loadReadable } from '../../../teams/load';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; teamId: string; playerId: string }>; searchParams: Promise<{ noredirect?: string }> };

export default async function PlayerById({ params, searchParams }: Props) {
  const { tournamentSlug, teamId, playerId } = await params;
  const href = await loadReadable(tournamentSlug, teamId, playerId);
  if (!href) notFound();
  redirect((await searchParams).noredirect === '1' ? `${href}?noredirect=1` : href);
}
