// A step of Terminarz as it stands under a match: with its tabs, though the address names the match.
// Not a route.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import type { Step } from '@/features/schedule';
import { SeasonCalendar, StepScreen } from '@/features/schedule/view';
import { PageColumn } from '@/features/site/frame';
import type { loadSchedule } from './schedule/load';
import { preloadBold, scheduleTabs } from './schedule/tabs';

type Loaded = NonNullable<Awaited<ReturnType<typeof loadSchedule>>>;

export async function StepPage({ data: { shell, view, calendar }, step }: { data: Loaded; step: Step | null }) {
  setRequestLocale(shell.locale);
  preloadBold(view);
  const { site, schedule } = await getMessages();
  const at = step && step.key !== view.opening?.key ? { kind: 'schedule' as const, step: step.key } : { kind: 'schedule' as const };
  return (
    <NextIntlClientProvider messages={{ site, schedule }}>
      <PageColumn tabs={await scheduleTabs(view)} at={at}>
        {step ? <StepScreen view={view} step={step} /> : <SeasonCalendar entries={calendar ?? []} dates={shell} />}
      </PageColumn>
    </NextIntlClientProvider>
  );
}
