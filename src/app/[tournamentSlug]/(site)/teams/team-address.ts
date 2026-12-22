// Where a team's address leads today, decided by the site's one table of old addresses
// (src/features/site/domain/redirects.ts): Drużyny with the team lit (`/teams?team=<id>`) until
// WP-09e gives the team a page of its own. Null: no such public tournament, or the team is not one of it.

import { hrefOf } from '@/features/site';
import { isTeamOf } from '@/features/teams/queries';
import { tournamentHref } from '@/features/tournaments';
import { loadShell } from '../../load-shell';

/** The ids the platform gives and the imported tournaments have; anything else is not looked up. */
const TEAM_ID = /^[A-Za-z0-9_-]{1,128}$/;

export async function teamSectionHref(slug: string, teamId: string): Promise<string | null> {
  const shell = await loadShell(slug);
  if (!shell || !TEAM_ID.test(teamId) || !(await isTeamOf(shell.id, teamId))) return null;
  return hrefOf(tournamentHref(shell), { kind: 'team', id: teamId });
}
