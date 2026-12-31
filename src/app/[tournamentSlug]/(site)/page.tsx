// Start (NAVIGATION.md section 15), the front page of a tournament, on server data. Its moment and every
// countdown belong to the browser: the stored page holds what follows from the data alone.

import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { StartScreen } from '@/features/start/view';
import { textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { loadStart } from './load';

// Rendered on the first request, then served from the cache until a tag of its data is invalidated
// (docs/overhaul/spikes/WP-08.md); a build reads no database.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

/** Its title and description are the tournament's own, from the layout. */
export default async function StartPage({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const data = await loadStart((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  // The links row is bolder than the text of the other pages' first screens.
  for (const { href, type } of textFonts(data.shell.theme, [600], assetOrigin())) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  const { start } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ start }}>
      <StartScreen page={data.page} name={data.shell.name} />
    </NextIntlClientProvider>
  );
}
