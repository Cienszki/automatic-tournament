// Nagrody (docs/overhaul/prototypes/navigation/PRIZES.md): each prize with who stands closest to it,
// server-rendered in the frame. Only where the organizer switched prizes on.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { hrefOf } from '@/features/site';
import { Moved } from '@/features/site/frame';
import { PrizesView } from '@/features/content/view-prizes';
import { loadPrizesPage as load } from './load';

// Rendered on the first request, then served from the cache until a tag of its data is invalidated
// (docs/overhaul/spikes/WP-08.md); a build reads no database.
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
  setRequestLocale(data.frame.locale);
  const t = await getTranslations('prizesPage');
  return { title: `${t('title')} – ${data.frame.name}`, ...(data.onStart ? { robots: { index: false } } : {}) };
}

export default async function PrizesPage({ params }: Props) {
  const data = await load((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.frame.locale);
  for (const { href, type } of data.fonts) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  // One or two prizes stand on Start itself: the browser goes on to it (the address of a kept page cannot answer with a clean redirect).
  if (data.onStart) return <Moved to={hrefOf(data.base, { kind: 'start' })} />;
  return <PrizesView lines={data.lines} graphic={data.graphic} base={data.base} />;
}
