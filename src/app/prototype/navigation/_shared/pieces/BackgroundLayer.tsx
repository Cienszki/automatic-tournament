'use client';

// The tournament's background, as the site paints it: the theme's colour or gradient, its image with
// the overlay, and the drifting lights. Fixed, behind everything, once per page.

import { useTournament } from '@/context/TournamentContext';
import { TournamentBackground } from '@/features/tournaments/components/TournamentBackground';
import { PageAtmosphere } from '@/components/ui/PageAtmosphere';
import { useChromeImages } from '../context';

export function BackgroundLayer({ lights = true, variant = 0 }: { lights?: boolean; /** Where the lights stand; change it for another place. */ variant?: number }) {
  const { theme } = useTournament();
  const images = useChromeImages();
  return (
    <>
      <div className="fixed inset-0 z-0 pointer-events-none" style={{ background: theme.backgroundGradient || theme.backgroundColor }} aria-hidden />
      <TournamentBackground theme={theme} image={images.background} />
      {lights && <PageAtmosphere primaryColor={theme.primaryColor} secondaryColor={theme.secondaryColor} variant={variant} headingGlow={false} light={theme.themeStyle === 'light'} />}
    </>
  );
}
