// One step of Terminarz at its own address: `round-2`, `matchday-3`, `playoffs-2`, `lan`, or a page
// of days by its first day. Any other day of the page, and `playoffs` alone, lead to it for now: a
// match that moves can change which day a page begins with, so no browser may keep the way.

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { hrefOf } from '@/features/site';
import { stepAt, stepName } from '@/features/schedule';
import { StepScreen } from '@/features/schedule/view';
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
  if (!step) notFound();
  setRequestLocale(data.shell.locale);
  return { ...data, step, key };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { shell, view, step } = await load(props);
  const t = await getTranslations('schedule');
  return { title: `${stepName(t, step.name, view.season, 'long')} – ${t('title')} – ${shell.name}` };
}

export default async function ScheduleStepPage(props: Props) {
  const { view, step, key } = await load(props);
  if (step.key !== key) redirect(hrefOf(view.base, { kind: 'schedule', step: step.key }));
  return <StepScreen view={view} step={step} />;
}
