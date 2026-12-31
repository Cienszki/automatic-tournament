'use client';

// Statystyki's two rows of folder tabs: the six kinds and the pages of the current one (NAVIGATION.md
// sections 2 and 15). In the browser because the second row follows the address; the section's layout
// stays mounted, so the band never re-mounts and never changes its height.

import { useEffect, useMemo, type ReactNode } from 'react';
import { CATEGORY_IDS, categoryOf, categoryPlaces, pathOf, samePlace, statsOrder, type Place } from '@/features/site';
import { PageColumn, useFrame, type TabRow } from '@/features/site/frame';
import { playsRounds } from '../domain/pages';
import { useWords } from './stats-context';

/** A stats page's word in the messages: its word in the address, or the round's name for a tournament of rounds. */
export function pageWord(place: Place, format: string): string {
  if (place.kind !== 'stats-page') return 'overview';
  const word = pathOf(place).slice('/stats/'.length);
  return word === 'team-of-the-week' && playsRounds(format) ? 'team-of-the-round' : word;
}

export function StatsTabs({ format, children }: { format: string; children: ReactNode }) {
  const t = useWords();
  const { here, setBeside } = useFrame();
  const category = categoryOf(here) ?? 'overview';
  const rows = useMemo<TabRow[]>(() => [
    { label: t('tabs'), current: category, tabs: CATEGORY_IDS.map((id) => ({ key: id, place: categoryPlaces(id)[0], label: t(`category.${id}`) })) },
    { label: t('pagesOf'), tabs: categoryPlaces(category).map((place) => ({ key: pathOf(place), place, label: t(`page.${pageWord(place, format)}`) })) },
  ], [t, category, format]);
  // The arrow keys walk every page in the order of the kinds, not only those of the row.
  useEffect(() => {
    const order = statsOrder();
    const i = order.findIndex((p) => samePlace(p, here));
    if (i >= 0) setBeside({ prev: order[i - 1] ?? null, next: order[i + 1] ?? null, labels: { prev: t('previousPage'), next: t('nextPage') } });
    return () => setBeside(null);
  }, [here, setBeside, t]);
  return <PageColumn tabs={rows}>{children}</PageColumn>;
}
