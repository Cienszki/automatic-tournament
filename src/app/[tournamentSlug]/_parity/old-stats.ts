// Test helper of the statistics' parity test (stats.db.test.ts): the payload the old site publishes for
// a captured tournament. The old builder itself (src/lib/stats-lab/build-dataset.ts, what
// /api/stats/dataset serves) runs on the captured documents: this file only stands in for Firestore.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';
import type { StatsDataset } from '@/features/stats';
import { readManifest } from '../../../../scripts/tools/capture/lib/format';
import { readCaptureKinds, type Doc } from '../../../../scripts/import/source';

interface Collection { doc: (id: string) => { path: string; collection: (name: string) => Collection }; where: (field: string, op: '==', value: unknown) => Collection; get: () => Promise<{ docs: unknown[]; empty: boolean }> }

/** The captured documents behind the reads the old code uses: a collection's documents, by id as Firestore gives them. What it writes lands in `written`. */
function firestoreOf(docs: readonly Doc[], written: Map<string, unknown> = new Map()) {
  const byParent = new Map<string, Doc[]>();
  for (const d of docs) byParent.set(d.path.slice(0, d.path.lastIndexOf('/')), [...(byParent.get(d.path.slice(0, d.path.lastIndexOf('/'))) ?? []), d]);
  const collection = (path: string, keep: (d: Doc) => boolean = () => true): Collection => ({
    doc: (id) => ({ path: `${path}/${id}`, collection: (name) => collection(`${path}/${id}/${name}`) }),
    where: (field, _op, value) => collection(path, (d) => keep(d) && (d.data as Record<string, unknown>)[field] === value),
    get: async () => {
      const found = [...(byParent.get(path) ?? [])].filter(keep).sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((d) => ({ id: d.id, data: () => d.data, ref: { collection: (name: string) => collection(`${d.path}/${name}`) } }));
      return { docs: found, empty: !found.length };
    },
  });
  const batch = () => ({ set: ({ path }: { path: string }, data: unknown) => { written.set(path, data); }, commit: async () => {} });
  return { collection, batch };
}

const source = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/server/lib/admin', () => ({ ensureAdminInitialized: () => {}, getAdminDb: () => source.db }));
vi.mock('../../../../server/lib/admin', () => ({ ensureAdminInitialized: () => {}, getAdminDb: () => source.db }));

const documentsOf = (root: string, slug: string) => {
  const dir = join(root, slug);
  const manifest = readManifest(dir);
  return { tournamentId: manifest.tournamentId, docs: [...readCaptureKinds(dir, manifest).values()].flat() };
};

export async function oldDataset(root: string, slug: string): Promise<StatsDataset> {
  const { tournamentId, docs } = documentsOf(root, slug);
  source.db = firestoreOf(docs);
  const { buildStatsDataset } = await import('@/lib/stats-lab/build-dataset');
  return await buildStatsDataset(tournamentId) as StatsDataset;
}

export interface OldRanking { entries: { name: string; avgScore: number; games: number }[]; gameCount: number }
/** The rankings the old calculator writes when it runs on these documents, by list ("carry", "teams"). */
export async function oldRankings(root: string, slug: string, change: (d: Doc) => Doc = (d) => d): Promise<Record<string, OldRanking>> {
  const { tournamentId, docs } = documentsOf(root, slug);
  const written = new Map<string, unknown>();
  source.db = firestoreOf(docs.map(change), written);
  const { recalculatePerformanceRankings } = await import('@/lib/performance-rankings-calculator');
  await recalculatePerformanceRankings(tournamentId!);
  return Object.fromEntries([...written].map(([path, data]) => [path.slice(path.lastIndexOf('/') + 1), data as OldRanking]));
}

/** The rankings the site showed: the calculator's documents as they were captured. */
export const storedRankings = (dir: string): Record<string, OldRanking> => Object.fromEntries(
  readFileSync(join(dir, 'performanceRankings.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => {
    const { path, data } = JSON.parse(line) as { path: string; data: OldRanking };
    return [path.slice(path.lastIndexOf('/') + 1), data];
  }),
);
