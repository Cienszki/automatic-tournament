// The teams page of a tournament on the new platform: server-rendered from PostgreSQL through
// cached queries, inside the tournament layout (theme, navbar), no loading screen. WP-09a replaces
// the view with the old page's look.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TeamsView } from '@/features/teams';
import { loadTeamsPage as load } from './load';

// Rendered on the first request for each tournament, then served from the cache until a tag of
// its data is invalidated. Nothing is rendered at build time: a build reads no database.
// `force-static` keeps it static whatever a server function below reads (a header, a cookie).
// Known cost: the 404 of a made-up slug is stored like a page (docs/overhaul/spikes/WP-08.md).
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
  const t = await getTranslations('teams');
  return { title: `${t('title')} – ${data.frame.name}` };
}

export default async function TeamsPage({ params }: Props) {
  const data = await load((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.frame.locale);
  return <TeamsView tournament={data.frame} teams={data.teams} />;
}
