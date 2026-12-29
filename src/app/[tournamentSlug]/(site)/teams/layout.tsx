// Around every page of Drużyny: the band of teams with the shown team's header, and the sign-ups. A
// layout stays mounted across moves, so the band stands while the visitor goes from team to team.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';
import { TeamsSection } from '@/features/teams/view';
import { textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { loadShell } from '../../load-shell';
import { loadTeamsLayout } from './load';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function TeamsLayout({ children, params }: Props) {
  const slug = (await params).tournamentSlug;
  const shell = await loadShell(slug);
  const data = shell && (await loadTeamsLayout(slug));
  if (!shell || !data) notFound();
  setRequestLocale(shell.locale);
  // The tournament layout asks for the fonts of every page; names in bold are this page's own.
  for (const { href, type } of textFonts(shell.theme, [700], assetOrigin())) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  const { teamPage } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ teamPage }}>
      <TeamsSection {...data}>{children}</TeamsSection>
    </NextIntlClientProvider>
  );
}
