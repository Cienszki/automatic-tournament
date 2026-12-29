// Tabela: every group or division side by side, the qualifier's tables at this moment, or before the
// draw the season's format with its tables empty.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TablesScreen } from '@/features/tables/view';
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
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  const t = await getTranslations('tables');
  return { title: `${t(`kinds.${data.view.kind}`)} – ${data.shell.name}` };
}

export default async function TablesPage({ params }: Props) {
  const data = await loadTables((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  return <TablesScreen view={data.view} preview={data.preview} />;
}
