// Terminarz's folder tabs: its steps, in the frame's one band (NAVIGATION.md sections 2 and 9).

import type { TabRow } from '@/features/site/frame';
import { stepTabs, type ScheduleView } from '@/features/schedule';
import { getTranslations } from 'next-intl/server';

/** The one row of tabs, or none before the draw and for a schedule of one step. */
export async function scheduleTabs(view: ScheduleView): Promise<TabRow[] | null> {
  if (!view.steps.length) return null;
  const t = await getTranslations('schedule');
  return [{ label: t('tabs'), tabs: stepTabs(view, t) }];
}
