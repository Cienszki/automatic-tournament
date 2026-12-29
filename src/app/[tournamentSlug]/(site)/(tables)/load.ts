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

/** Tabela's folder tabs: a Swiss with its chart, its table and its LAN, or the groups together, each group and the playoffs; none for a single page. */
export async function tablesTabs(view: TablesView): Promise<TabRow[] | null> {
  // A bracket nobody has drawn up yet has no tab; the LAN's four places are known from the start.
  const places = tablesPlaces(view.shape).filter((p) => p.kind !== 'bracket' || (view.drawn && view.bracket.length > 0));
  const t = await getTranslations('tables');
  const words = { swiss: t('sections.swiss'), tables: t(`kinds.${view.kind}`), lan: t('lines.lan'), bracket: t('playoffs') } as const;
  // Each group's own table stands behind a tab of its own; a single group is the table itself.
  const groups = view.drawn && !view.shape.lan && view.groups.length > 1 ? view.groups.map((g) => ({ key: g.id, place: { kind: 'group', id: g.slug } as const, label: g.name })) : [];
  const tabs = places.flatMap((place) => [{ key: place.kind, place, label: words[place.kind as keyof typeof words] }, ...(place.kind === 'tables' ? groups : [])]);
  return tabs.length < 2 ? null : [{ label: t('kinds.table'), tabs }];
}
