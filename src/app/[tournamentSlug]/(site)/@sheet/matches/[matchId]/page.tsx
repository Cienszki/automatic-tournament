// A match opened from a shared link: its window over its step of Terminarz (../../../matches), drawn
// on the server.

import { MatchInSheet, type MatchProps } from '../../../matches/sheet';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; matchId: string }[] {
  return [];
}

export default function MatchPage(props: MatchProps) {
  return <MatchInSheet {...props} />;
}
