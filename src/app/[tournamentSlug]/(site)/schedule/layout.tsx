// Terminarz's section: the page column with a folder tab per step (WP-09c). It stays mounted while
// the visitor moves between steps, so the tabs never re-mount.

import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { PageColumn } from '@/features/site/frame';
import { loadSchedule } from './load';
import { preloadBold, scheduleTabs } from './tabs';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function ScheduleLayout({ children, params }: Props) {
  const data = await loadSchedule((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  preloadBold(data.view);
  // The frame's words for its own parts, and the schedule's for the few parts the browser completes.
  const { site, schedule } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ site, schedule }}>
      <PageColumn tabs={await scheduleTabs(data.view)}>{children}</PageColumn>
    </NextIntlClientProvider>
  );
}
