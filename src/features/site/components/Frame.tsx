'use client';

// The frame's root on the page: the tournament's background, the rail (a computer), the phone's
// bar, the page, the 2 px line, and the moves. Both layouts are in the server's HTML and CSS shows
// the one that fits (1024 px, as the old navbar), so the first paint is right on both.
//
// Moves: a plain click on a link to a page of the frame, anywhere inside it (the rail, the tabs, a
// page's own links), is taken before Next's link sees it and made through `go`, which wraps Next's
// client navigation in "Mgła" (motion.ts); a click in the rail, the bar or the tabs on a link to an
// old page goes through `go` too, for its 2 px line. A page's own links to old pages stay Next's.

import dynamic from 'next/dynamic';
import { Suspense, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PageAtmosphere } from '@/components/ui/PageAtmosphere';
import { TournamentRedirect } from '@/components/tournament/TournamentRedirect';
import { useAuth } from '@/context/AuthContext';
import { useTournament } from '@/context/TournamentContext';
import { TournamentBackground, type ChromeImages } from '@/features/tournaments';
import { parsePath } from '../domain/places';
import { isBuilt } from '../domain/redirects';
import { pathAfter, useFrame } from './frame-context';
import { FrameKeys } from './Keys';
import { useBackCloses } from './layers';
import { PhoneBar } from './Phone';
import { Rail } from './Rail';
import { Tips } from './Tips';

const SearchDialog = dynamic(() => import('./SearchDialog'), { ssr: false });
/** Packs are hidden only for signed-in visitors: a guest never loads what draws them. */
const PackFinder = dynamic(() => import('@/components/card-lab/PackFinder').then((m) => m.PackFinder), { ssr: false });

/** Search is loaded the first time it opens, and stays. */
function SearchHost() {
  const { searchOpen } = useFrame();
  const opened = useRef(false);
  if (searchOpen) opened.current = true;
  return opened.current ? <SearchDialog /> : null;
}

/** The frame's own navigation: the rail, the phone's bar and the folder tabs. */
const FRAME_NAV = '.site-rail, .site-bar, .site-band';

/**
 * The address of a plain click the frame moves itself: a link to a page of the frame anywhere in it,
 * or any link of the tournament in the frame's own navigation (an old page too, so that its 2 px
 * line shows while that page comes). Null when Next's link should have it, or the page itself: a place
 * in the page that is shown, and a link marked `data-site-own` (a rule's number).
 */
export function frameLinkOf(event: MouseEvent, base: string): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target as Element | null;
  const a = target?.closest?.('a');
  if (!a || a.closest('dialog') || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (a.hasAttribute('data-site-own') || (url.hash && url.pathname === window.location.pathname)) return null;
  const rest = pathAfter(base, url.pathname);
  if (rest === null) return null;
  // An address of the old one-page home names another page than its path; the server knows which.
  const framePage = !url.searchParams.has('view') && isBuilt(parsePath(rest));
  return framePage || a.closest(FRAME_NAV) ? `${url.pathname}${url.search}${url.hash}` : null;
}

function ProgressLine() {
  const { slow } = useFrame();
  return slow ? <span aria-hidden className="site-progress"><span /></span> : null;
}

export function FrameRoot({ background, sheet, children }: { background: ChromeImages['background']; sheet?: ReactNode; children: ReactNode }) {
  const { data, go } = useFrame();
  const { tournament, theme } = useTournament();
  const { user } = useAuth();
  const root = useRef<HTMLDivElement>(null);
  useBackCloses();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onClick = (event: MouseEvent) => {
      const href = frameLinkOf(event, data.base);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      // A link says when its move takes the place of the page in the history (from player to player).
      go(href, { replace: !!(event.target as Element).closest('a')?.hasAttribute('data-site-replace') });
    };
    el.addEventListener('click', onClick, true);
    return () => el.removeEventListener('click', onClick, true);
  }, [data.base, go]);
  const style = {
    background: theme.backgroundGradient || theme.backgroundColor,
    ...(data.rail.ink ? { '--site-rail-ink': data.rail.ink } : {}),
    ...(data.rail.font ? { '--site-rail-font': data.rail.font } : {}),
  } as CSSProperties;
  return (
    <div ref={root} className="site" data-light={data.light ? '' : undefined} style={style}>
      <TournamentBackground theme={theme} image={background} />
      {/* The drifting lights of the theme's two colours: all a tournament without a picture has behind its pages. */}
      <PageAtmosphere primaryColor={theme.primaryColor} secondaryColor={theme.secondaryColor} light={data.light} />
      <ProgressLine />
      <aside className="site-rail"><div className="site-rail-in"><Rail /></div></aside>
      <div className="site-scene">
        <main className="site-page">
          {/* Keyed by tournament, so a page's state never carries over to the next tournament. */}
          <ErrorBoundary key={tournament?.id} section="tournament">{children}</ErrorBoundary>
        </main>
      </div>
      <PhoneBar />
      <ErrorBoundary key={tournament?.slug} section="match">{sheet}</ErrorBoundary>
      <FrameKeys />
      <SearchHost />
      {user && <PackFinder />}
      <Tips root={root} />
      {/* The redirect to a newer edition reads the query (`?noredirect=1`), which a static page only
          knows in the browser; it renders nothing (FEATURES row 7). */}
      {tournament?.redirectToSlug && <Suspense fallback={null}><TournamentRedirect /></Suspense>}
    </div>
  );
}
