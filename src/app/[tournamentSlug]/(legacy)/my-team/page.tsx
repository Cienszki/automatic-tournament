// Moja drużyna's address until WP-17 builds its page. Letnia Batalia keeps its own old page; every newer
// tournament manages the team on the account page, and the server says so (one redirect, no page drawn first).

import { redirect } from 'next/navigation';
import MyTeamView from '@/components/team/MyTeamView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tournamentSlug: string }>; searchParams: Promise<{ noredirect?: string }> };

export default async function MyTeamPage({ params, searchParams }: Props) {
  const { tournamentSlug } = await params;
  // The tournament the old code calls `isLegacyTournament` (TournamentContext).
  if (tournamentSlug === 'letnia') return <MyTeamView />;
  redirect(`/${tournamentSlug}/account${(await searchParams).noredirect === '1' ? '?noredirect=1' : ''}`);
}
