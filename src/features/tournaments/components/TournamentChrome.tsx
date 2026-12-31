'use client';

// What surrounds the pages of a tournament that are not in the new frame yet: the background, the navbar
// and the page's width. Rendered on the server with the rest of the page (the tournament comes from the
// provider the layout seeds), so the first response is the finished page. The only client-side decisions
// are the ones that depend on the address (the full-width pages) and on the visitor (the navbar's
// per-user parts).

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PackFinder } from '@/components/card-lab/PackFinder';
import { TournamentNavbar } from '@/components/layout/TournamentNavbar';
import { TournamentRedirect } from '@/components/tournament/TournamentRedirect';
import { useTournament } from '@/context/TournamentContext';
import type { ChromeImages } from './chrome-images';
import { TournamentBackground } from './TournamentBackground';

/** Pages whose banner spans the whole window: they lay out their own width. */
const FULL_BLEED = ['/account', '/caster'];

export function TournamentChrome({ images, children }: { images: ChromeImages; children: ReactNode }) {
  const pathname = usePathname();
  const { tournament, theme, getTournamentPath } = useTournament();
  if (!tournament) return null;
  const isFullBleed = FULL_BLEED.some((page) => pathname === getTournamentPath(page));

  const page = (
    <div
      className="flex flex-col min-h-screen text-foreground relative"
      style={{ background: theme.backgroundGradient || theme.backgroundColor }}
    >
      <TournamentBackground theme={theme} image={images.background} />
      <TournamentNavbar images={images} />
      <PackFinder />
      <main className={isFullBleed ? 'flex-grow relative z-10' : 'flex-grow container mx-auto px-4 py-8 relative z-10'}>
        {/* Keyed by tournament, so a page's state never carries over to the next tournament. */}
        <ErrorBoundary key={tournament.id} section="tournament">{children}</ErrorBoundary>
      </main>
    </div>
  );

  // The redirect to a newer edition reads the query (`?noredirect=1`), which a static page only
  // knows in the browser. It renders nothing, so the page is in the HTML and is mounted once.
  if (!tournament.redirectToSlug) return page;
  return <><Suspense fallback={null}><TournamentRedirect /></Suspense>{page}</>;
}
