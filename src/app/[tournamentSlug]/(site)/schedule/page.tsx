// Terminarz on the step of the live or next match, or the season's calendar before the draw. Which
// step that is follows from the results alone (features/schedule/domain/steps.ts, `openingStep`), so
// this stored page is right without a clock: a result or a new time invalidates it.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SeasonCalendar, StepScreen } from '@/features/schedule/view';
import { loadSchedule } from './load';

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
  const data = await loadSchedule((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  const t = await getTranslations('schedule');
  return { title: `${t('title')} – ${data.shell.name}` };
}

export default async function SchedulePage({ params }: Props) {
  const data = await loadSchedule((await params).tournamentSlug);
  if (!data) notFound();
  const { shell, view, calendar } = data;
  setRequestLocale(shell.locale);
  return view.opening ? <StepScreen view={view} step={view.opening} /> : <SeasonCalendar entries={calendar ?? []} dates={shell} />;
}
