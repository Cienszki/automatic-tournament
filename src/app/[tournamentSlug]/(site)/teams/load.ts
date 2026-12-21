// What the teams page reads, kept out of page.tsx so a test can run it (a page file may export only
// what Next expects). Null means "no such public tournament": the page answers not-found.

import { orderTeams } from '@/features/teams';
import { getTeamList } from '@/features/teams/queries';
import { frameOf } from '@/features/tournaments/queries';
import { loadShell } from '../../load-shell';

export async function loadTeamsPage(slug: string) {
  // Public only: a draft is null here as soon as `tags.tournament(id)` is invalidated (platform/tenancy).
  const shell = await loadShell(slug);
  if (!shell) return null;
  // Only a league's groups are divisions, whose tier orders the list and colours the cards.
  const league = shell.formatPreset === 'league';
  return { frame: frameOf(shell), league, teams: orderTeams(await getTeamList(shell.id), { league, locale: shell.locale }) };
}
