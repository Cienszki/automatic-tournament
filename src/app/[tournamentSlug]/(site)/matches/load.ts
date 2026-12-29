// What a match's window reads, for the page a shared link opens and for the sheet over another page.
// Null: no such public tournament, no such match in it, or a free win, which has no page.

import 'server-only';
import { cache } from 'react';
import { hrefOf, ID } from '@/features/site';
import { buildMatchWindow, comesFromTables, matchAt, matchPlace } from '@/features/schedule';
import { getMatchDetail } from '@/features/schedule/queries';
import { deriveModel } from '@/features/stats';
import { getCachedDataset, getCachedStandings } from '@/features/stats/queries';
import { loadSchedule } from '../schedule/load';

/** The readable address of a match, whatever slug or id an address gives it; null for none. */
export async function loadMatchAddress(slug: string, address: string): Promise<string | null> {
  const data = ID.test(address) ? await loadSchedule(slug) : null;
  const m = data && matchAt(data.view.season, address);
  return data && m && m.status !== 'bye' ? hrefOf(data.view.base, matchPlace(m)) : null;
}

/** `address`: the match's slug, or its id (an address from before the slugs). */
export const loadMatch = cache(async (slug: string, address: string) => {
  const data = ID.test(address) ? await loadSchedule(slug) : null;
  const m = data && matchAt(data.view.season, address);
  if (!data || !m || m.status === 'bye') return null;
  const [detail, dataset, tables] = await Promise.all([
    getMatchDetail(data.shell.id, m.id), getCachedDataset(data.shell.id), comesFromTables(m) ? getCachedStandings(data.shell.id) : null,
  ]);
  if (!detail) return null;
  return { ...data, m, window: buildMatchWindow(data.view, m, detail, dataset && deriveModel(dataset), tables ?? []) };
});
