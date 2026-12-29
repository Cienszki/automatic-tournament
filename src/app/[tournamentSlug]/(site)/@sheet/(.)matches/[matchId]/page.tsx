// A match opened from a page of the tournament: its window over that page, at the match's own address.
// Next gives the tab no title from an intercepted page: the sheet does (MatchSheet.tsx).

import { MatchInSheet, type MatchProps } from '../../../matches/sheet';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; matchId: string }[] {
  return [];
}

export default function OpenedMatchPage(props: MatchProps) {
  return <MatchInSheet {...props} />;
}
