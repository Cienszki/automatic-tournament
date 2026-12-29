// The LAN of a Swiss tournament: its four teams, or the places of the qualifier they come from. Another
// tournament has no such page.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BracketScreen } from '@/features/tables/view';
import { loadTables } from '../load';

// Rendered on the first request for each tournament, then served from the cache until a tag of its
// data is invalidated. Nothing that depends on the time is in it.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await loadTables((await params).tournamentSlug);
  if (!data || !data.view.shape.lan) notFound();
  setRequestLocale(data.shell.locale);
  const t = await getTranslations('tables');
  return { title: `${t('lines.lan')} – ${data.shell.name}` };
}

export default async function LanPage({ params }: Props) {
  const data = await loadTables((await params).tournamentSlug);
  if (!data || !data.view.shape.lan) notFound();
  setRequestLocale(data.shell.locale);
  return <BracketScreen view={data.view} />;
}
