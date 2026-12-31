// What Przegląd shows before the first game: the organizer's earlier editions, read from their own cached
// datasets. Null when there is none with a game; the page then keeps its one line.

import { deriveModel, heroName, pastView, type PastSeason } from '@/features/stats';
import { getCachedDataset } from '@/features/stats/queries';
import { getEarlierEditions } from '@/features/tournaments/queries';
import { loadSeason } from '../teams/load';

export async function loadPast(tournamentId: string) {
  const seasons = (await Promise.all((await getEarlierEditions(tournamentId)).map(async ({ id, slug, name }): Promise<(PastSeason & { slug: string }) | null> => {
    const dataset = await getCachedDataset(id);
    return dataset?.perfs.length ? { slug, name, model: deriveModel(dataset) } : null;
  }))).filter((s) => s !== null);
  if (!seasons.length) return null;
  const newest = (await loadSeason(seasons[0].slug))?.season;
  const winner = Object.entries(newest?.places ?? {}).find(([, [from, to]]) => from === 1 && to === 1)?.[0];
  return pastView(seasons, newest?.teamById.get(winner ?? '')?.name.trim() ?? null, heroName);
}
