// Where a team's address leads: the home page's teams section, opened on the team (`?view=teams`),
// which WP-10 renders on the server. Null: no such public tournament, or the team is not one of it.

import { isTeamOf } from '@/features/teams/queries';
import { tournamentHref } from '@/features/tournaments';
import { loadShell } from '../load-shell';

/** The ids the platform gives and the imported tournaments have; anything else is not looked up. */
const TEAM_ID = /^[A-Za-z0-9_-]{1,128}$/;

export async function teamSectionHref(slug: string, teamId: string): Promise<string | null> {
  const shell = await loadShell(slug);
  if (!shell || !TEAM_ID.test(teamId) || !(await isTeamOf(shell.id, teamId))) return null;
  return `${tournamentHref(shell)}?${new URLSearchParams({ view: 'teams', team: teamId }).toString()}`;
}
