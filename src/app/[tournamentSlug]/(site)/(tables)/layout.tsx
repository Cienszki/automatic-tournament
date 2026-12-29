// Tabela's section: the page column with a folder tab per view (NAVIGATION.md sections 2 and 9). It
// stays mounted while the visitor moves between the tables, a group, the chart and the bracket, so
// the tabs never re-mount; a group's page keeps the tab of the tables.

import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PageColumn } from '@/features/site/frame';
import { preloadBold } from '../schedule/tabs';
import { loadTables, tablesTabs } from './load';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function TablesLayout({ children, params }: Props) {
  const data = await loadTables((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  // The heads of the tables and of the rounds are semi-bold, which some fonts keep in a file of its own.
  preloadBold(data.view.schedule, [600, 700]);
  // The tables' words stay on the server: nothing the browser completes here needs one.
  return <PageColumn tabs={await tablesTabs(data.view)}>{children}</PageColumn>;
}
