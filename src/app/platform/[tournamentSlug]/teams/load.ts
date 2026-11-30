// What the teams page reads, kept out of page.tsx so a test can run it (a page file may export only
// what Next expects). Null means "no such public tournament": the page answers not-found.

import { getTeamList } from '@/features/teams/queries';
import { getTournamentFrame, resolveTournamentSlug } from '@/features/tournaments/queries';

// The slug rule of app.tournaments; anything else cannot be a tournament.
const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;

export async function loadTeamsPage(slug: string) {
  if (!SLUG.test(slug)) return null;
  // Public only: a draft is null here as soon as `tags.tournament(id)` is invalidated (platform/tenancy).
  const id = await resolveTournamentSlug(slug);
  if (!id) return null;
  const [frame, teams] = await Promise.all([getTournamentFrame(id), getTeamList(id)]);
  // Read from the same invalidation as the slug lookup; checked again so a page never shows a draft.
  if (!frame || frame.status === 'draft') return null;
  return { frame, teams };
}
