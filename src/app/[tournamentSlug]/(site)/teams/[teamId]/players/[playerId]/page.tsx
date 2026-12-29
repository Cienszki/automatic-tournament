// A player of a team (`/teams/<team>/players/<player>`): their panel, in the team's columns. The address
// of one who left the team leads to the team; old addresses with ids are answered in ../../../../team.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Moved } from '@/features/site/frame';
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
  if (!shell || !found) return {};
  return 'data' in found ? { title: `${found.data.page.name} (${found.data.teamName}) – ${shell.name}` } : { robots: { index: false } };
}

export default async function PlayerPage({ params }: Props) {
  const { tournamentSlug, teamId, playerId } = await params;
  const found = await loadPlayer(tournamentSlug, teamId, playerId);
  if (!found) notFound();
  if ('moved' in found) return <Moved to={found.moved} />;
  const { page, faces, fits } = found.data;
  return <PlayerPanel page={page} faces={faces} fits={fits} />;
}
