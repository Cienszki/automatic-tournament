// Przygotowanie do meczu: a page of its own over the whole window, outside the tabs of Statystyki and not
// in the navigation (NAVIGATION.md section 15). The season's teams and matches stay while the visitor goes
// from one pair of teams to another.

import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { PrepSeason } from '@/features/draft-prep/view';
import { StatsProvider } from '@/features/stats/view';
import { preloadBold } from '../schedule/tabs';
import { rulersOf } from '../stats/load';
import { loadPrep, NO_DIRECTORY } from './load';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function PrepLayout({ children, params }: Props) {
  const data = await loadPrep((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  preloadBold(data.shell);
  const { matchPrep, statsPages, statistic } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ matchPrep, statsPages, statistic }}>
      <StatsProvider directory={NO_DIRECTORY} rulers={rulersOf(data.shell)}>
        <PrepSeason context={data.context}>{children}</PrepSeason>
      </StatsProvider>
    </NextIntlClientProvider>
  );
}
