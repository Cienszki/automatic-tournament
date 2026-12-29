// The match in the sheet's slot: the same content over the page it was opened from
// (`@sheet/(.)matches`) and over its step of Terminarz (`@sheet/matches`, a shared link).

import { setRequestLocale } from 'next-intl/server';
import { MatchContent, NoMatch } from '@/features/schedule/view';
import { loadMatch } from './load';

export interface MatchProps { params: Promise<{ tournamentSlug: string; matchId: string }> }

/** No sheet for a match the tournament does not have: the page says so. */
export async function MatchInSheet({ params }: MatchProps) {
  const { tournamentSlug, matchId } = await params;
  const found = await loadMatch(tournamentSlug, matchId);
  if (!found) return <NoMatch />;
  setRequestLocale(found.shell.locale);
  return <MatchContent w={found.window} />;
}
