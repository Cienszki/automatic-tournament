// The match in the sheet's slot: the same content over the page it was opened from
// (`@sheet/(.)matches`) and over its step of Terminarz (`@sheet/matches`, a shared link).

import { setRequestLocale } from 'next-intl/server';
import { MatchContent, NoMatch } from '@/features/schedule/view';
import { countUnknown } from '../../load-shell';
import { loadMatch } from './load';

export interface MatchProps { params: Promise<{ tournamentSlug: string; matchId: string }> }

/**
 * No sheet for a match the tournament does not have: the page says so. The slot's own address
 * (`/<slug>/(.)matches/<anything>`) has no such page, and its answer is stored all the same.
 */
export async function MatchInSheet({ params }: MatchProps) {
  const { tournamentSlug, matchId } = await params;
  const found = await loadMatch(tournamentSlug, matchId);
  if (!found) {
    await countUnknown(tournamentSlug);
    return <NoMatch />;
  }
  setRequestLocale(found.shell.locale);
  return <MatchContent w={found.window} />;
}
