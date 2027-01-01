// Terminarz's folder tabs: its steps, in the frame's one band (NAVIGATION.md sections 2 and 9).

import type { TabRow } from '@/features/site/frame';
import { stepTabs, type ScheduleView } from '@/features/schedule';
import { textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { getTranslations } from 'next-intl/server';
import { preload } from 'react-dom';

/** The tournament layout asks for the fonts of every page; bold text (the tabs, a match's players) is this section's own. */
export function preloadBold({ theme }: Pick<ScheduleView, 'theme'>, weights: readonly number[] = [700]): void {
  for (const { href, type } of textFonts(theme, weights, assetOrigin())) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
}

/** The one row of tabs, or none before the draw and for a schedule of one step. */
export async function scheduleTabs(view: ScheduleView): Promise<TabRow[] | null> {
  if (!view.steps.length) return null;
  const t = await getTranslations('schedule');
  return [{ label: t('tabs'), tabs: stepTabs(view, t) }];
}
