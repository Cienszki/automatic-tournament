// Every page of a tournament: the tournament, its theme, title and navigation come from the server
// in the first response (WP-08, ARCHITECTURE.md 2.1). The tournament is found only through
// platform/tenancy (a draft is never served) and read in one cached statement; an unknown slug is
// a real 404, sent before anything else because no loading screen wraps the page.
//
// Moved pages live in `(site)/`, whose layout draws the frame of NAVIGATION.md (WP-09b), and are
// static per tournament; the pages not moved yet are in `(legacy)/`, whose layout keeps the old
// navbar (`TournamentChrome`). See docs/overhaul/spikes/WP-08.md and WP-09b.md.

import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { preconnect, preload } from 'react-dom';
import { TournamentProvider } from '@/context/TournamentContext';
import { chromeImages, firstScreen, openGraphLocale, themeStyle, toTournamentConfig } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { loadShell, noTournament } from './load-shell';

// A page that waits on the database fails in seconds instead of holding a function for minutes
// (the pool's statement timeout is 10 s, docs/overhaul/spikes/WP-06.md).
export const maxDuration = 15;

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export async function generateMetadata({ params }: Pick<Props, 'params'>, parent: ResolvingMetadata): Promise<Metadata> {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  setRequestLocale(shell.locale);
  const t = await getTranslations('tournamentShell');
  const description = shell.description?.trim() || t('description', { name: shell.name });
  const favicon = shell.theme.logos.favicon;
  // The site's title pattern ("… | dota2inhouse.pl", root layout) for this page and every page below.
  const template = (await parent).title?.template ?? '%s';
  return {
    title: { absolute: template.replace('%s', shell.name), template },
    description,
    openGraph: { type: 'website', title: shell.name, description, locale: openGraphLocale(shell.locale) },
    twitter: { card: 'summary_large_image', title: shell.name, description },
    ...(favicon ? { icons: { icon: favicon } } : {}),
  };
}

export default async function TournamentLayout({ children, params }: Props) {
  const { tournamentSlug } = await params;
  const shell = await loadShell(tournamentSlug);
  if (!shell) return noTournament(tournamentSlug);
  setRequestLocale(shell.locale);
  const style = themeStyle(shell.theme);
  // Asked for with the HTML, not after the style sheet and the layout: the first paint has them.
  const needs = firstScreen(shell.theme, assetOrigin());
  for (const { href, cors } of needs.preconnect) preconnect(href, cors ? { crossOrigin: 'anonymous' } : undefined);
  const images = chromeImages(shell.theme);
  if (images.background?.preload) preload(images.background.preload, { as: 'image', fetchPriority: 'high' });
  for (const { href, type } of needs.fonts) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  return (
    <>
      {/* The theme as CSS, in the HTML: the first paint has the tournament's colours and fonts. */}
      <style dangerouslySetInnerHTML={{ __html: style.css }} />
      {style.googleFontUrls.map((href) => <link key={href} rel="stylesheet" href={href} />)}
      {/* The tournament's language for everything inside (<html lang> stays the platform's until WP-29),
          and its slug for the old per-tournament style sheets (src/styles), which match it with :has(). */}
      <div lang={shell.locale} data-tournament={shell.slug} className={`contents theme-${shell.slug}`}>
        <TournamentProvider tournament={toTournamentConfig(shell)}>
          {children}
        </TournamentProvider>
      </div>
    </>
  );
}
