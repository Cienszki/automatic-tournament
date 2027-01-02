// The page under a match opened from a shared link: its step of Terminarz (the match itself is the
// sheet's, @sheet/matches). The middleware sends an old address with the match's id to ../../match; one
// that only looks like a slug (`ub-r1-p3`) opens the match, and the browser goes on to its readable address.

import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { matchPlace, matchTitle, stepOf } from '@/features/schedule';
import { hrefOf } from '@/features/site';
import { Moved } from '@/features/site/frame';
import { nothingHere } from '../../../load-shell';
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
  return { title: `${matchTitle(words, found.view.season, found.m)} – ${found.shell.name}`, ...(found.m.slug !== matchId && { robots: { index: false } }) };
}

export default async function UnderMatchPage({ params }: MatchProps) {
  const { tournamentSlug, matchId } = await params;
  const found = await loadMatch(tournamentSlug, matchId);
  if (!found) return nothingHere(tournamentSlug);
  const { view, m } = found;
  return (
    <>
      {m.slug !== matchId && <Moved to={hrefOf(view.base, matchPlace(m))} />}
      <StepPage data={found} step={stepOf(view.season, view.steps, m)} />
    </>
  );
}
