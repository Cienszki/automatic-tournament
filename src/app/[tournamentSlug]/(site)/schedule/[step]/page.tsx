// One step of Terminarz at its own address: `round-2`, `matchday-3`, `playoffs-2`, `lan`, or a page
// of days by its first day. Any other day of the season, and `playoffs` alone, show the step they stand
// in, and the browser goes on to its own address: a match that moves can change which day a page begins
// with, so no redirect may be kept. A day outside the season names nothing.

import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { hrefOf } from '@/features/site';
import { Moved } from '@/features/site/frame';
import { stepAt, stepName } from '@/features/schedule';
import { StepScreen } from '@/features/schedule/view';
import { nothingHere } from '../../../load-shell';
import { loadSchedule } from '../load';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; step: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string; step: string }> };

async function load({ params }: Props) {
  const { tournamentSlug, step: key } = await params;
  const data = await loadSchedule(tournamentSlug);
  const step = data && stepAt(data.view.steps, key);
  if (!step) return nothingHere(tournamentSlug);
  setRequestLocale(data.shell.locale);
  return { ...data, step, key };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { shell, view, step, key } = await load(props);
  const t = await getTranslations('schedule');
  return { title: `${stepName(t, step.name, view.season, 'long')} – ${t('title')} – ${shell.name}`, ...(step.key !== key && { robots: { index: false } }) };
}

export default async function ScheduleStepPage(props: Props) {
  const { view, step, key } = await load(props);
  return (
    <>
      {step.key !== key && <Moved to={hrefOf(view.base, { kind: 'schedule', step: step.key })} />}
      <StepScreen view={view} step={step} />
    </>
  );
}
