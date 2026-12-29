// A team's address (`/teams/<team>`): its columns are the layout's; this page gives the title, and sends
// an old address (the team's id, every link before WP-09e) to the readable one.

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { loadShell } from '../../../load-shell';
import { loadTeamAddress } from '../load';

// Kept as a page is (see ../page.tsx): a made-up team's 404 too, until the teams change.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; teamId: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string; teamId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tournamentSlug, teamId } = await params;
  const [shell, found] = await Promise.all([loadShell(tournamentSlug), loadTeamAddress(tournamentSlug, teamId)]);
  return shell && found && 'data' in found ? { title: `${found.data.name} – ${shell.name}` } : {};
}

export default async function TeamPage({ params }: Props) {
  const { tournamentSlug, teamId } = await params;
  const found = await loadTeamAddress(tournamentSlug, teamId);
  if (!found) notFound();
  if ('moved' in found) redirect(found.moved);
  return null;
}
