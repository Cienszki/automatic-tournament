// The frame of a tournament's public site (NAVIGATION.md, WP-09b) around every page that moved out
// of `(legacy)`: the rail on a computer, the phone's bar, search, the account, the keys and "Mgła".
// A layout stays mounted across moves, so the rail never re-renders or moves. Everything here is the
// same for every visitor (static per tournament); who is looking is asked for after the page shows.
//
// `sheet` is the match window's slot (a parallel route): `@sheet/(.)matches/[matchId]` intercepts a
// match opened from a page and stands over that page, `@sheet/matches/[matchId]` is a shared link's.

import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { getPrizesPlace } from '@/features/content/queries';
import { comingOf, liveOf } from '@/features/schedule';
import { getScheduleView } from '@/features/schedule/queries';
import { frameDataOf, LiveProvider, SiteFrame } from '@/features/site/frame';
import { shapeOf, tablesDoor } from '@/features/tables';
import { chromeImages, signUpsOpen, textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { WarmLogos } from '@/ui/WarmLogos';
import { loadShell } from '../load-shell';

type Props = { children: React.ReactNode; sheet: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

/** The page reaches under a phone's rounded corners and its home bar; the frame keeps out of them (site.css). */
export const viewport: Viewport = { viewportFit: 'cover' };

export default async function SitePagesLayout({ children, sheet, params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  setRequestLocale(shell.locale);
  const images = chromeImages(shell.theme);
  // The rail's Start shows the organizer's mark from the first paint; the inline logo waits for a hover.
  const mark = images.organizerLogo;
  if (mark) preload(mark.src, { as: 'image', ...(mark.srcSet ? { imageSrcSet: mark.srcSet } : {}), media: '(min-width: 1024px) and (hover: hover)' });
  // The phone's bar has a bold word on every page.
  const bold = textFonts(shell.theme, [700], assetOrigin());
  // Only the frame's own words: the pages give their client parts their own namespaces.
  const [{ site }, schedule, prizes] = await Promise.all([getMessages(), getScheduleView(shell), getPrizesPlace(shell)]);
  const { registration } = shell.settings;
  const signUps = schedule.season.matches.length === 0 && signUpsOpen(shell.status, registration) && registration.closesAt;
  const ahead = { closes: signUps ? Date.parse(signUps) : null, matches: comingOf(schedule) };
  const logos = [...schedule.season.teams.values()].flatMap((team) => team.logoUrl ?? []);
  return (
    <NextIntlClientProvider messages={{ site }}>
      {bold.map(({ href, type }) => <link key={href} rel="preload" as="font" href={href} type={type} crossOrigin="anonymous" media="(max-width: 1023px), (hover: none)" />)}
      <WarmLogos logos={logos} />
      <LiveProvider tournamentId={shell.id} state={liveOf(schedule)} ahead={ahead}>
        <SiteFrame data={frameDataOf(shell, images, tablesDoor(shapeOf(shell.stages), schedule.season.matches), prizes === 'page')} background={images.background} sheet={sheet}>
          {children}
        </SiteFrame>
      </LiveProvider>
    </NextIntlClientProvider>
  );
}
