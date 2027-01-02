// One group or division: its table, and who played whom. Its address is the group's name; the old
// addresses' ids name the same page.

import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { groupAt } from '@/features/schedule';
import { hrefOf, ID } from '@/features/site';
import { Moved } from '@/features/site/frame';
import { GroupScreen, TablesScreen } from '@/features/tables/view';
import { nothingHere } from '../../../../load-shell';
import { loadTables } from '../../load';

// Rendered on the first request for each tournament, then served from the cache until a tag of its
// data is invalidated. Nothing that depends on the time is in it.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string; group: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string; group: string }> };

async function load({ params }: Props) {
  const { tournamentSlug, group } = await params;
  const data = await loadTables(tournamentSlug);
  const found = data && ID.test(group) ? groupAt(data.view.groups, group) : null;
  if (!data || !found) return nothingHere(tournamentSlug);
  setRequestLocale(data.shell.locale);
  return { ...data, group: found };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { shell, group, view } = await load(props);
  return view.shape.lan ? { title: shell.name, robots: { index: false } } : { title: `${group.name} – ${shell.name}` };
}

export default async function GroupPage(props: Props) {
  const { view, preview, group } = await load(props);
  // A LAN qualifier is one group to the database, and its tables are the qualifier's: the same page as
  // `/tables`, whose address the browser takes (a stored page cannot redirect with one header).
  if (view.shape.lan) return <><Moved to={hrefOf(view.schedule.base, { kind: 'tables' })} /><TablesScreen view={view} preview={preview} /></>;
  // Before the draw a group has no teams yet: the format is shown, as on the page of every group.
  return view.drawn ? <GroupScreen view={view} group={group} /> : <TablesScreen view={view} preview={preview} />;
}
