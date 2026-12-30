// Drużyny (`/teams`) opens a team at once, the same for every visitor: who plays next, or the winner
// (`openingTeam`). The browser leads a member of a team on to their next rival. NAVIGATION.md section 3.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TeamColumns } from '@/features/teams/view';
import { loadShell } from '../../load-shell';
import { loadFirstTeam } from './load';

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
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  const t = await getTranslations({ locale: shell.locale, namespace: 'teamPage' });
  return { title: `${t('title')} – ${shell.name}` };
}

export default async function TeamsPage({ params }: Props) {
  const slug = (await params).tournamentSlug;
  const shell = await loadShell(slug);
  if (!shell) notFound();
  setRequestLocale(shell.locale);
  const first = await loadFirstTeam(slug);
  return first && <TeamColumns {...first} />;
}
