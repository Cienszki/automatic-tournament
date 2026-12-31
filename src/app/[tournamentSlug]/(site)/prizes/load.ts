// What the prizes page reads, kept out of page.tsx so a test can run it. Null means "no such public
// tournament", or one whose organizer has not switched prizes on: the page answers not-found.

import { getPrizeRace, getPrizesPlace } from '@/features/content/queries';
import { getCachedDataset } from '@/features/stats/queries';
import { textFonts, tournamentHref } from '@/features/tournaments';
import { frameOf } from '@/features/tournaments/queries';
import { assetOrigin } from '@/platform/origins';
import { pictureAddress } from '@/platform/text';
import { loadShell } from '../../load-shell';

export async function loadPrizesPage(slug: string) {
  const shell = await loadShell(slug);
  if (!shell?.features.prizes.enabled) return null;
  const { displayMode, imageUrl } = shell.presentation.prizesPage;
  const [lines, place] = await Promise.all([getPrizeRace(shell.id, getCachedDataset), getPrizesPlace(shell)]);
  return {
    frame: frameOf(shell), base: tournamentHref(shell), lines, onStart: place === 'start',
    // The names of the winners and the leaders are the page's only bold text.
    fonts: lines.some((x) => x.now.kind !== 'open' && x.now.kind !== 'running') ? textFonts(shell.theme, [700], assetOrigin()) : [],
    graphic: displayMode === 'image' ? pictureAddress(imageUrl) : null,
  };
}
