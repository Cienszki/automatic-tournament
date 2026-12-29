// What Tabela's pages read, kept out of the pages so a test can run it. Null means "no such public
// tournament": the page answers not-found.

import 'server-only';
import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import { getSchedule, getScheduleView } from '@/features/schedule/queries';
import type { TabRow } from '@/features/site/frame';
import { buildTablesView, formatPreview, tablesPlaces, type TablesView } from '@/features/tables';
import { createTablesQuery } from '@/features/tables/queries';
import { loadShell } from '../../load-shell';

const getTables = createTablesQuery(getSchedule);

/** Read once however many of the layout, the page and its metadata ask while one page renders. */
export const loadTables = cache(async (slug: string) => {
  const shell = await loadShell(slug);
  if (!shell) return null;
  const [schedule, data] = await Promise.all([getScheduleView(shell), getTables(shell.id)]);
  const view = buildTablesView(schedule, data, shell.stages);
  const { registration } = shell.settings;
  const teams = [...schedule.season.teams.values()].filter((t) => t.status !== 'rejected' && t.status !== 'banned');
  const preview = formatPreview(view, data, { open: shell.status === 'registration', signedUp: teams.length, limit: registration.maxTeams ?? null });
  return { shell, view, preview };
});

/** Tabela's folder tabs: a Swiss with its chart, its table and its LAN, or the groups and the playoffs; none for a single page. */
export async function tablesTabs(view: TablesView): Promise<TabRow[] | null> {
  // A bracket nobody has drawn up yet has no tab; the LAN's four places are known from the start.
  const places = tablesPlaces(view.shape).filter((p) => p.kind !== 'bracket' || (view.drawn && view.bracket.length > 0));
  if (places.length < 2) return null;
  const t = await getTranslations('tables');
  const words = { swiss: t('sections.swiss'), tables: t(`kinds.${view.kind}`), lan: t('lines.lan'), bracket: t('playoffs') } as const;
  return [{ label: t('kinds.table'), tabs: places.map((place) => ({ key: place.kind, place, label: words[place.kind as keyof typeof words] })) }];
}
