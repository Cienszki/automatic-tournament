// A team's address (`/teams/<team>`): its columns are the layout's; this page gives the title. An old
// address (the team's id, every link before WP-09e) is answered before it gets here (../../team).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Moved } from '@/features/site/frame';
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
  if (!shell || !found) return {};
  return 'data' in found ? { title: `${found.data.name} – ${shell.name}` } : { robots: { index: false } };
}

export default async function TeamPage({ params }: Props) {
  const { tournamentSlug, teamId } = await params;
  const found = await loadTeamAddress(tournamentSlug, teamId);
  if (!found) notFound();
  return 'moved' in found ? <Moved to={found.moved} /> : null;
}
