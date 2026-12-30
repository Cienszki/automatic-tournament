// Test helper of the parity test (parity.db.test.ts): the Firestore documents of a capture as the old
// pages read them in the browser. The capture is read as it is, without the import tool's adapters, so
// that a mistake in the import shows up as a difference.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readManifest } from '../../../../scripts/tools/capture/lib/format';
import { readCaptureKinds, type Doc } from '../../../../scripts/import/source';

/** Old documents have no schema. */
export type Data = Record<string, any>;

export interface OldCapture {
  slug: string;
  /** The old site's `tournament.type`; Letnia's comes from the code. */
  type: 'league' | 'swiss' | 'mmr-limited';
  /** Letnia lives in root collections (`isLegacyTournament`). */
  legacy: boolean;
  docs: (kind: string) => { id: string; path: string; parent: string; data: Data }[];
  /** The global `players` collection, empty when the capture is not at hand. */
  globalPlayers: { id: string; data: Data }[];
  /** The team documents of the other tournaments captured with it: a guest may be on one of their rosters. */
  otherTeams: Data[];
  /** Its tables follow the owner's rule that a 0:0 gives no points (withCorrections in old-tables.ts). */
  nothingForNobody?: true;
}

const byPath = (a: Doc, b: Doc) => (a.path < b.path ? -1 : 1);

export function readOldCapture(root: string, slug: string): OldCapture {
  const dir = join(root, slug);
  const manifest = readManifest(dir);
  const kinds = readCaptureKinds(dir, manifest);
  // A collection read without an order comes in document id order.
  const docs = (kind: string) => [...(kinds.get(kind) ?? [])].sort(byPath).map((d) => ({ id: d.id, path: d.path, parent: d.parent.split('/').pop() ?? '', data: d.data as Data }));
  const globalDir = join(root, '_global');
  const globalPlayers = existsSync(join(globalDir, 'manifest.json'))
    ? (readCaptureKinds(globalDir, readManifest(globalDir)).get('players') ?? []).map((d) => ({ id: d.id, data: d.data as Data })) : [];
  const otherTeams = readdirSync(root).filter((name) => name !== slug && existsSync(join(root, name, 'teams.jsonl')))
    .flatMap((name) => (readCaptureKinds(join(root, name), readManifest(join(root, name))).get('teams') ?? []).map((d) => d.data as Data));
  const legacy = manifest.layout === 'legacy-root';
  return { slug, legacy, type: legacy ? 'mmr-limited' : docs('tournaments')[0].data.type, docs, globalPlayers, otherTeams };
}

/** What `new Date(value)` meant on the old page, for a visitor in Poland: a time without a zone is local. */
export function oldTime(value: unknown): number | null {
  if (typeof value !== 'string' || !value) return null;
  if (/(Z|[+-]\d\d:\d\d)$/.test(value)) return Date.parse(value);
  const asUtc = Date.parse(`${value}Z`);
  const warsaw = Date.parse(`${new Date(asUtc).toLocaleString('sv-SE', { timeZone: 'Europe/Warsaw' }).replace(' ', 'T')}Z`);
  return asUtc - (warsaw - asUtc);
}
