// A player of a team (`/teams/<team>/players/<player>`): their panel, in the team's columns. Old
// addresses with ids lead to the readable one; one who left the team, to the team.

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PlayerPanel } from '@/features/teams/view';
import { loadShell } from '../../../../../load-shell';
import { loadPlayer } from '../../../load';

// Kept as a page is (see ../../../page.tsx).
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; teamId: string; playerId: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string; teamId: string; playerId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tournamentSlug, teamId, playerId } = await params;
  const [shell, found] = await Promise.all([loadShell(tournamentSlug), loadPlayer(tournamentSlug, teamId, playerId)]);
  return shell && found && 'data' in found ? { title: `${found.data.page.name} (${found.data.teamName}) – ${shell.name}` } : {};
}

export default async function PlayerPage({ params }: Props) {
  const { tournamentSlug, teamId, playerId } = await params;
  const found = await loadPlayer(tournamentSlug, teamId, playerId);
  if (!found) notFound();
  if ('moved' in found) redirect(found.moved);
  const { page, faces, fits } = found.data;
  return <PlayerPanel page={page} faces={faces} fits={fits} />;
}
