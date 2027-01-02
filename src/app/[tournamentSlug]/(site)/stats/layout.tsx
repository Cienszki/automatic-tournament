// Statystyki's section: the page column with its two rows of folder tabs, the six kinds and the pages of
// the current one (NAVIGATION.md sections 2, 9 and 15), and the season's people, which every page names by
// id and a browser gets once a visit (src/features/stats/components/section-data.tsx). It stays mounted while the visitor moves between its pages, so the tabs never re-mount.

import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { shareSection } from '@/features/stats/section';
import { StatsSection, StatsTabs } from '@/features/stats/view';
import { preloadBold } from '../schedule/tabs';
import { loadStats, sectionOf } from './load';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function StatsLayout({ children, params }: Props) {
  const data = await loadStats((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  preloadBold(data.shell);
  const { statsPages, statistic } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ statsPages, statistic }}>
      <StatsSection source={shareSection(data.shell.slug, sectionOf(data))}>
        <StatsTabs format={data.format}>{children}</StatsTabs>
      </StatsSection>
    </NextIntlClientProvider>
  );
}
