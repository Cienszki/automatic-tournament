// A team's address. Until WP-09e gives the team a page, it opens Drużyny with the team lit; this page only sends the
// visitor there, with a temporary redirect that nothing stores.

import { notFound, redirect } from 'next/navigation';
import { teamSectionHref } from '../team-address';

// Answered per request, so that no cache keeps the redirect or the 404 of a made-up team.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string; teamId: string }> };

export default async function TeamPage({ params }: Props) {
  const { tournamentSlug, teamId } = await params;
  const href = await teamSectionHref(tournamentSlug, teamId);
  if (!href) notFound();
  redirect(href);
}
