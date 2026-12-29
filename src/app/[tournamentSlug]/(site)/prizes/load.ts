// What the prizes page reads, kept out of page.tsx so a test can run it. Null means "no such public
// tournament", or one whose organizer has not switched prizes on: the page answers not-found.

import { getPrizeRace } from '@/features/content/queries';
import { getCachedDataset } from '@/features/stats/queries';
import { tournamentHref } from '@/features/tournaments';
import { frameOf } from '@/features/tournaments/queries';
import { loadShell } from '../../load-shell';

export async function loadPrizesPage(slug: string) {
  const shell = await loadShell(slug);
  if (!shell?.features.prizes.enabled) return null;
  const { displayMode, imageUrl } = shell.presentation.prizesPage;
  return {
    frame: frameOf(shell), base: tournamentHref(shell), lines: await getPrizeRace(shell.id, getCachedDataset),
    graphic: displayMode === 'image' && imageUrl ? imageUrl : null,
  };
}
