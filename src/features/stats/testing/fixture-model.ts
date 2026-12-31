// The season model of a committed fixture, for tests of what the pages show.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deriveModel } from '../domain/derive';
import type { Model } from '../domain/model';
import type { StatsDataset } from '../domain/types';

const kept = new Map<string, Model>();

export function fixtureModel(slug: 'pdl-s2' | 'wiosenna'): Model {
  const hit = kept.get(slug);
  if (hit) return hit;
  const model = deriveModel(JSON.parse(readFileSync(join(process.cwd(), 'fixtures/exports', slug, 'published/stats-dataset.json'), 'utf8')) as StatsDataset);
  kept.set(slug, model);
  return model;
}

/** The season as it was before the games that began at `start` (unix seconds) and later. */
export function modelBefore(model: Model, start: number): Model {
  const keep = model.ds.games.map((g) => g.start < start);
  const index = keep.map((_, i) => keep.slice(0, i).filter(Boolean).length);
  return deriveModel({
    ...model.ds, games: model.ds.games.filter((_, i) => keep[i]),
    perfs: model.ds.perfs.filter(([game]) => keep[game]).map(([game, ...rest]) => [index[game], ...rest] as StatsDataset['perfs'][number]),
  });
}
