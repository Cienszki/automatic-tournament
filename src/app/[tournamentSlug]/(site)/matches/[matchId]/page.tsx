// The page under a match opened from a shared link: its step of Terminarz (the match itself is the
// sheet's, @sheet/matches). An address with the match's id leads for good to the readable one.

import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { matchTitle, stepOf } from '@/features/schedule';
import { hrefOf } from '@/features/site';
import { loadMatch } from '../load';
import type { MatchProps } from '../sheet';
import { StepPage } from '../../step-page';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; matchId: string }[] {
  return [];
}

/** "Meld z Zaskoczenia – Ja w sprawie pumy – Letnia Batalia". */
export async function generateMetadata({ params }: MatchProps): Promise<Metadata> {
  const { tournamentSlug, matchId } = await params;
  const found = await loadMatch(tournamentSlug, matchId);
  if (!found) return {};
  setRequestLocale(found.shell.locale);
  const words = { t: await getTranslations('schedule'), r: await getTranslations('rounds') };
  return { title: `${matchTitle(words, found.view.season, found.m)} – ${found.shell.name}` };
}

export default async function UnderMatchPage({ params }: MatchProps) {
  const { tournamentSlug, matchId } = await params;
  const found = await loadMatch(tournamentSlug, matchId);
  if (!found) notFound();
  const { view, m } = found;
  if (m.slug !== matchId) permanentRedirect(hrefOf(view.base, { kind: 'match', id: m.slug }));
  return <StepPage data={found} step={stepOf(view.season, view.steps, m)} />;
}
