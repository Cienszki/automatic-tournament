// The old addresses of the tables and the playoffs (`/groups`, `/divisions`, `/divisions/<id>`,
// `/playoffs`; the old one-page home's `?view=` addresses of a group and of the playoffs come here
// too) and the places that replaced them. Route handlers and not pages: a redirect decided while a
// stored page is made sends its Location twice, and Node's fetch then follows a joined address.
// Temporary (307) like the home's; the address is relative, so it works behind any host.

import 'server-only';
import { groupAt } from '@/features/schedule';
import { getScheduleView } from '@/features/schedule/queries';
import { hrefOf, ID, type Place } from '@/features/site';
import { tablesPlaces, shapeOf } from '@/features/tables';
import { tournamentHref } from '@/features/tournaments';
import { loadShell } from '../../load-shell';

type Shell = NonNullable<Awaited<ReturnType<typeof loadShell>>>;

/**
 * A group by its old id (or its name); a group nobody has goes to the tables. So does the one group of
 * a LAN qualifier: its tables are the qualifier's, by stage, and it has no table of points.
 */
export async function groupPlace(shell: Shell, id: string | null): Promise<Place> {
  if (!id || !ID.test(id) || shapeOf(shell.stages).lan) return { kind: 'tables' };
  const group = groupAt((await getScheduleView(shell)).season.groups, id);
  return group ? { kind: 'group', id: group.slug } : { kind: 'tables' };
}

/** The playoffs of this format: the bracket or the LAN, else the tables. */
export const playoffsPlace = async (shell: Shell): Promise<Place> =>
  tablesPlaces(shapeOf(shell.stages)).find((p) => p.kind === 'bracket' || p.kind === 'lan') ?? { kind: 'tables' };

/** The answer of an old address: `noredirect=1` (an old edition's page asked for itself) is kept, the rest of the query is not. */
export async function moved(request: Request, slug: string, place: (shell: Shell) => Promise<Place>): Promise<Response> {
  const shell = await loadShell(slug);
  if (!shell) return new Response(null, { status: 404 });
  const kept = new URL(request.url).searchParams.get('noredirect') === '1' ? '?noredirect=1' : '';
  return new Response(null, { status: 307, headers: { location: `${hrefOf(tournamentHref(shell), await place(shell))}${kept}`, 'cache-control': 'no-store' } });
}
