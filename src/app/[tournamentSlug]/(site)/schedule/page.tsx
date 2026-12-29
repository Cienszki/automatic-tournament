// The schedule of a tournament on the new platform: server-rendered from PostgreSQL through cached
// queries, every match in the first response. The match dialog reads its details when it opens
// (/api/v1/matches/detail).

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { opensWithBoldText } from '@/features/schedule';
import { ScheduleView } from '@/features/schedule/view';
import { textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { loadSchedulePage as load } from './load';

// Rendered on the first request for each tournament, then served from the cache until a tag of
// its data is invalidated (see ../teams/page.tsx). Nothing that depends on the time is in it.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.tournament.locale);
  const t = await getTranslations('schedulePage');
  return { title: `${t('title')} – ${data.tournament.name}` };
}

export default async function SchedulePage({ params }: Props) {
  const data = await load((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.tournament.locale);
  // The tournament layout asks for the fonts of every page; bold text is this page's own.
  const bold = opensWithBoldText(data.schedule.layout) ? textFonts(data.theme, [700], assetOrigin()) : [];
  for (const { href, type } of bold) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  return <ScheduleView tournament={data.tournament} schedule={data.schedule} />;
}
