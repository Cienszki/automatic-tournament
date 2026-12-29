// The frame of a tournament's public site (NAVIGATION.md, WP-09b) around every page that moved out
// of `(legacy)`: the rail on a computer, the phone's bars, search, the account, the keys and "Mgła".
// A layout stays mounted across moves, so the rail never re-renders or moves. Everything here is the
// same for every visitor (static per tournament); who is looking is asked for after the page shows.
//
// `sheet` is the match window's slot (a parallel route): `@sheet/(.)matches/[matchId]` intercepts a
// match opened from a page and stands over that page, `@sheet/matches/[matchId]` is a shared link's.

import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { liveOf } from '@/features/schedule';
import { getScheduleView } from '@/features/schedule/queries';
import { frameDataOf, LiveProvider, SiteFrame } from '@/features/site/frame';
import { shapeOf, tablesDoor } from '@/features/tables';
import { chromeImages } from '@/features/tournaments';
import { loadShell } from '../load-shell';

type Props = { children: React.ReactNode; sheet: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function SitePagesLayout({ children, sheet, params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  setRequestLocale(shell.locale);
  const images = chromeImages(shell.theme);
  // The rail's Start shows the organizer's mark from the first paint; the inline logo waits for a hover.
  const mark = images.organizerLogo;
  if (mark) preload(mark.src, { as: 'image', ...(mark.srcSet ? { imageSrcSet: mark.srcSet } : {}), media: '(min-width: 1024px)' });
  // Only the frame's own words: the pages give their client parts their own namespaces.
  const [{ site }, schedule] = await Promise.all([getMessages(), getScheduleView(shell)]);
  return (
    <NextIntlClientProvider messages={{ site }}>
      <LiveProvider tournamentId={shell.id} state={liveOf(schedule)}>
        <SiteFrame data={frameDataOf(shell, images, tablesDoor(shapeOf(shell.stages), schedule.season.matches))} background={images.background} sheet={sheet}>
          {children}
        </SiteFrame>
      </LiveProvider>
    </NextIntlClientProvider>
  );
}
