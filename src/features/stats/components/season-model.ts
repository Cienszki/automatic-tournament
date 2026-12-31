'use client';

// The whole season in the browser, for what has to reckon with every game itself: the quick games and
// match preparation. Fetched once a visit, after the page shows; everything else of Statystyki is in the
// pages' HTML.

import { useEffect, useState } from 'react';
import { useFrame } from '@/features/site/frame';
import { deriveModel, type Model } from '../domain/derive';
import type { StatsDataset } from '../domain/types';

const asked = new Map<string, Promise<Model>>();
/** What has come already: a page opened again has it from its first render. */
const here = new Map<string, Model>();

function seasonOf(tournamentId: string): Promise<Model> {
  const known = asked.get(tournamentId);
  if (known) return known;
  const coming = fetch(`/api/v1/stats/dataset?tournamentId=${encodeURIComponent(tournamentId)}`)
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<StatsDataset>; })
    .then((dataset) => { const model = deriveModel(dataset); here.set(tournamentId, model); return model; });
  asked.set(tournamentId, coming);
  coming.catch(() => asked.delete(tournamentId));
  return coming;
}

/** Null until it is here. */
export function useSeasonModel(): Model | null | 'failed' {
  const { data: { tournamentId } } = useFrame();
  const [model, setModel] = useState<Model | null | 'failed'>(() => here.get(tournamentId) ?? null);
  useEffect(() => {
    let left = false;
    seasonOf(tournamentId).then((m) => { if (!left) setModel(m); }, () => { if (!left) setModel('failed'); });
    return () => { left = true; };
  }, [tournamentId]);
  return model;
}
