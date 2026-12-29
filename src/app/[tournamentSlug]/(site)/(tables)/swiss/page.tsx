// The Swiss part of the season as one chart, round by round. A tournament without a Swiss has no such
// page.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SwissScreen } from '@/features/tables/view';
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
  if (!data || !data.view.shape.swiss) notFound();
  setRequestLocale(data.shell.locale);
  const t = await getTranslations('tables');
  return { title: `${t('sections.swiss')} – ${data.shell.name}` };
}

export default async function SwissPage({ params }: Props) {
  const data = await loadTables((await params).tournamentSlug);
  if (!data || !data.view.shape.swiss) notFound();
  setRequestLocale(data.shell.locale);
  return <SwissScreen view={data.view} preview={data.preview} />;
}
