// The preview image every page of a tournament shows when its link is shared (ADR-08), made once
// per tournament on first request and cached like a page until the tournament's data changes.

import { TOURNAMENT_IMAGE_SIZE, logoData, tournamentImage } from '@/features/tournaments/components/tournament-image';
import { loadShell, noTournament } from './load-shell';

export const size = TOURNAMENT_IMAGE_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string }> };

export default async function OpenGraphImage({ params }: Props) {
  const { tournamentSlug } = await params;
  const shell = await loadShell(tournamentSlug);
  if (!shell) return noTournament(tournamentSlug);
  return tournamentImage(shell.name, shell.theme, await logoData(shell.theme.logos.main));
}
