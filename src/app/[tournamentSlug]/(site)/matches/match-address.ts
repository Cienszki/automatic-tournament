// Where a match's address leads until WP-09c gives it its sheet: Terminarz, which opens the match in
// its dialog (src/features/site/domain/redirects.ts). Null: no such public tournament, or the match
// is not one of it.

import { hrefOf, ID } from '@/features/site';
import { getSchedule } from '@/features/schedule/queries';
import { tournamentHref } from '@/features/tournaments';
import { loadShell } from '../../load-shell';

export async function matchHref(slug: string, matchId: string): Promise<string | null> {
  const shell = await loadShell(slug);
  if (!shell || !ID.test(matchId)) return null;
  const { matches } = await getSchedule(shell.id);
  if (!matches.some((m) => m.id === matchId)) return null;
  return hrefOf(tournamentHref(shell), { kind: 'match', id: matchId });
}
