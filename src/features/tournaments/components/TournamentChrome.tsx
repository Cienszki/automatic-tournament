'use client';

// What surrounds every page of a tournament: the background, the navbar, the footer and the page's
// width. Rendered on the server with the rest of the page (the tournament comes from the provider
// the layout seeds), so the first response is the finished page: no loading gate, no theme applied
// after load. The only client-side decisions are the ones that depend on the address (the home
// page's floating navbar, the full-width pages) and on the visitor (the navbar's per-user parts).

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PackFinder } from '@/components/card-lab/PackFinder';
import { Footer } from '@/components/layout/Footer';
import { TournamentNavbar } from '@/components/layout/TournamentNavbar';
import { TournamentRedirect } from '@/components/tournament/TournamentRedirect';
import { HomeNavigationProvider } from '@/context/HomeNavigationContext';
import { useTournament } from '@/context/TournamentContext';
import { heroVideoUrls } from '@/lib/hero-video';
import type { ChromeImages } from './chrome-images';
import { HeroGate } from './HeroGate';
import { TournamentBackground } from './TournamentBackground';

/** Pages whose banner spans the whole window: they lay out their own width. */
const FULL_BLEED = ['/account', '/caster'];

export function TournamentChrome({ images, children }: { images: ChromeImages; children: ReactNode }) {
  const pathname = usePathname();
  const { tournament, theme, getTournamentPath } = useTournament();
  if (!tournament) return null;
  const home = getTournamentPath('');
  const isHomePage = pathname === home || pathname === `${home}/`;
  const isFullBleed = FULL_BLEED.some((page) => pathname === getTournamentPath(page));

  const page = (
    <HomeNavigationProvider>
      <div
        className="flex flex-col min-h-screen text-foreground relative"
        style={{ background: theme.backgroundGradient || theme.backgroundColor }}
      >
        <TournamentBackground theme={theme} image={images.background} />
        {isHomePage ? (
          // On the home page the navbar floats over the snap-scroll sections, so it does not offset them.
          <div className="fixed top-0 left-0 right-0 z-50"><TournamentNavbar images={images} /></div>
        ) : (
          <TournamentNavbar images={images} />
        )}
        <PackFinder />
        <main className={isHomePage ? 'relative z-10' : isFullBleed ? 'flex-grow relative z-10' : 'flex-grow container mx-auto px-4 py-8 relative z-10'}>
          {/* Keyed by tournament, so a page's state never carries over to the next tournament. */}
          <ErrorBoundary key={tournament.id} section="tournament">
            <HeroGate videos={isHomePage ? heroVideoUrls(tournament) : []}>{children}</HeroGate>
          </ErrorBoundary>
        </main>
        {!isHomePage && <Footer />}
      </div>
    </HomeNavigationProvider>
  );

  // The redirect to a newer edition reads the query (`?noredirect=1`), which a static page only
  // knows in the browser; the page itself is in the HTML meanwhile. Most tournaments have none.
  if (!tournament.redirectToSlug) return page;
  return <Suspense fallback={page}><TournamentRedirect>{page}</TournamentRedirect></Suspense>;
}
