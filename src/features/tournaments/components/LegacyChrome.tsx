// The old pages' frame: the old navbar and footer (`TournamentChrome`), with the inline logo they lay
// the menu out around asked for with the HTML (WP-08). `(legacy)/layout.tsx` draws it; the moved
// pages get the new frame instead (src/features/site), and this leaves with the last old page.

import type { ReactNode } from 'react';
import type { TournamentShellRow } from '../domain/legacy-config';
import { chromeImages } from './chrome-images';
import { TournamentChrome } from './TournamentChrome';

export function LegacyChrome({ shell, children }: { shell: TournamentShellRow; children: ReactNode }) {
  const images = chromeImages(shell.theme);
  const logo = images.inlineLogo;
  return (
    <>
      {/* On a wide screen the menu's place depends on it; on a phone it can wait for the fonts. */}
      {logo && <link rel="preload" as="image" href={logo.src} imageSrcSet={logo.srcSet} media="(min-width: 1024px)" fetchPriority="high" />}
      <TournamentChrome images={images}>{children}</TournamentChrome>
    </>
  );
}
