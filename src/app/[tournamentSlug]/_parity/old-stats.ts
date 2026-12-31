// Test helper of the statistics' parity test (stats.db.test.ts): the payload the old site publishes for
// a captured tournament. The old builder itself (src/lib/stats-lab/build-dataset.ts, what
// /api/stats/dataset serves) runs on the captured documents: this file only stands in for Firestore.

import { join } from 'node:path';
import { vi } from 'vitest';
import type { StatsDataset } from '@/features/stats';
import { readManifest } from '../../../../scripts/tools/capture/lib/format';
import { readCaptureKinds, type Doc } from '../../../../scripts/import/source';

interface Collection { doc: (id: string) => { collection: (name: string) => Collection }; get: () => Promise<{ docs: unknown[] }> }

/** The captured documents behind the two reads the builder uses: a collection's documents, by id as Firestore gives them. */
function firestoreOf(docs: readonly Doc[]) {
  const byParent = new Map<string, Doc[]>();
  for (const d of docs) byParent.set(d.path.slice(0, d.path.lastIndexOf('/')), [...(byParent.get(d.path.slice(0, d.path.lastIndexOf('/'))) ?? []), d]);
  const collection = (path: string): Collection => ({
    doc: (id) => ({ collection: (name) => collection(`${path}/${id}/${name}`) }),
    get: async () => ({
      docs: [...(byParent.get(path) ?? [])].sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((d) => ({ id: d.id, data: () => d.data, ref: { collection: (name: string) => collection(`${d.path}/${name}`) } })),
    }),
  });
  return { collection };
}

const source = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/server/lib/admin', () => ({ ensureAdminInitialized: () => {}, getAdminDb: () => source.db }));

export async function oldDataset(root: string, slug: string): Promise<StatsDataset> {
  const dir = join(root, slug);
  const manifest = readManifest(dir);
  source.db = firestoreOf([...readCaptureKinds(dir, manifest).values()].flat());
  const { buildStatsDataset } = await import('@/lib/stats-lab/build-dataset');
  return await buildStatsDataset(manifest.tournamentId) as StatsDataset;
}
