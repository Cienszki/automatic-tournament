// A player's old address: opens the player's team, as the team's own address does (../../page.tsx).

import { notFound, redirect } from 'next/navigation';
import { teamSectionHref } from '../../../team-address';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; teamId: string; playerId: string }> };

export default async function PlayerPage({ params }: Props) {
  const { tournamentSlug, teamId } = await params;
  const href = await teamSectionHref(tournamentSlug, teamId);
  if (!href) notFound();
  redirect(href);
}
