// A team under the band. The open player's panel is the page below (`players/[playerId]`), drawn in the
// team's columns, so the line-up stands still while the visitor goes through the players.

import { TeamColumns } from '@/features/teams/view';
import { loadTeam } from '../load';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string; teamId: string }> };

export default async function TeamLayout({ children, params }: Props) {
  const { tournamentSlug, teamId } = await params;
  const data = await loadTeam(tournamentSlug, teamId);
  // The page answers for an address nobody has and for an old one: with the columns around it its
  // redirect would not reach the response's status, only the browser.
  return data?.page.slug === teamId ? <TeamColumns {...data}>{children}</TeamColumns> : children;
}
