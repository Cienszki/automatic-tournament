// What Przegląd shows before the first game: the organizer's newest earlier editions, read from their own
// cached shells and datasets, a few at a time. Null when none of them has a game; the page then keeps its
// one line. An edition renamed, moved to another address or taken down refreshes the page by its own tags.

import { deriveModel, heroName, pastView, type PastSeason } from '@/features/stats';
import { getCachedDataset } from '@/features/stats/queries';
import { getEarlierEditions, getTournamentShell } from '@/features/tournaments/queries';
import { loadSeason } from '../teams/load';

/** Whole seasons in the making at the same time. */
const AT_ONCE = 2;

async function editionOf(id: string): Promise<(PastSeason & { slug: string }) | null> {
  const [shell, dataset] = await Promise.all([getTournamentShell(id), getCachedDataset(id)]);
  return shell && shell.status !== 'draft' && dataset?.perfs.length ? { slug: shell.slug, name: shell.name, model: deriveModel(dataset) } : null;
}

export async function loadPast(tournamentId: string) {
  const ids = await getEarlierEditions(tournamentId);
  const seasons: (PastSeason & { slug: string })[] = [];
  for (let i = 0; i < ids.length; i += AT_ONCE) {
    seasons.push(...(await Promise.all(ids.slice(i, i + AT_ONCE).map(editionOf))).filter((s) => s !== null));
  }
  if (!seasons.length) return null;
  const newest = (await loadSeason(seasons[0].slug))?.season;
  const winner = Object.entries(newest?.places ?? {}).find(([, [from, to]]) => from === 1 && to === 1)?.[0];
  return pastView(seasons, newest?.teamById.get(winner ?? '')?.name.trim() ?? null, heroName);
}
