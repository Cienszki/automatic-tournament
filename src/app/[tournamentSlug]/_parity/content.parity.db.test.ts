// @vitest-environment node
// Regulamin and Nagrody show what the old pages showed, for the imported tournaments: every section
// and rule with the number the old page printed, its text and its commentary, and every prize the
// organizer had visible. The same sources as parity.db.test.ts: the published fixtures in CI, the
// four full captures where they are on disk.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RulebookSection } from '@/features/content';
import { listPrizes, listRules } from '@/features/content/queries';
import { numberRules, sortRuleSections } from '@/lib/rules-numbering';
import { tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { OWNER_CORRECTIONS } from '../../../../scripts/import/corrections';
import { runImport } from '../../../../scripts/import/run';
import { readOldCapture, type OldCapture } from './old-capture';

const ROOT = join(__dirname, '../../../..');
const FIXTURES = join(ROOT, 'fixtures', 'exports');
const CAPTURES = [process.env.IMPORT_DATA_EXPORTS, join(ROOT, 'data-exports'), join(ROOT, '..', 'overhaul', 'data-exports')]
  .find((d): d is string => !!d && existsSync(join(d, 'pdl', 'manifest.json')));

/** What the old page read from Firestore and printed: "3. Title", and each rule by its number. */
function oldRules(capture: OldCapture) {
  if (capture.legacy) return { titles: [], rules: [] };
  const paragraphs = capture.docs('rules.paragraphs');
  const sections = sortRuleSections(capture.docs('rules').map((s) => ({
    id: s.id, title: s.data.title || '', order: s.data.order || 0,
    paragraphs: paragraphs.filter((p) => p.path.includes(`/rules/${s.id}/`)).map((p) => ({
      id: p.id, content: p.data.content || '', commentary: p.data.commentary || undefined, order: p.data.order || 0, parentId: p.data.parentId || undefined,
    })),
  })));
  return {
    titles: sections.map((s) => `${s.order}. ${s.title.replace(/^\s*\d+\.\s+/, '').trim()}`),
    rules: numberRules(sections).map((r) => [r.ref, r.content, r.commentary?.trim() ? r.commentary : null]),
  };
}

/** The new page without its own addition: "pkt. 2.4" is a link to that rule. */
const plain = (text: string | null) => text?.replace(/\[(\d+(?:\.\d+)+)\]\(#rule-\1\)/g, '$1') ?? null;
const newRules = (book: RulebookSection[]) => ({
  titles: book.map((s) => `${s.number}. ${s.title}`),
  rules: book.flatMap((s) => s.rules.map((r) => [r.number, plain(r.body), plain(r.commentary)])),
});

function parity(slugs: string[], root: string, source: () => string[], published: string[]) {
  let t: TestDb;
  const idOf = async (slug: string) => (await t.db.select({ id: tournaments.id }).from(tournaments).where(eq(tournaments.slug, slug)))[0].id;
  beforeAll(async () => {
    t = await createTestDb();
    await runImport(t.db, source(), { anonymize: false, prune: false, publishedDirs: published });
  }, 300_000);
  afterAll(() => t.close());

  it.each(slugs)('%s: every rule has the number, the text and the commentary of the old page', async (slug) => {
    const old = oldRules(readOldCapture(root, slug));
    const book = await listRules(t.db, await idOf(slug));
    expect(newRules(book)).toEqual(old);
    if (slug === 'letnia') expect(old.rules).toEqual([]);
    else expect(old.rules.length).toBeGreaterThan(50);
    // Each section has an address of its own.
    expect(new Set(book.map((s) => s.slug)).size).toBe(book.length);
  });

  it.each(slugs)('%s: every prize the old page listed is there, or the owner listed it anew', async (slug) => {
    const capture = readOldCapture(root, slug);
    const old = capture.docs('prizes').filter((p) => p.data.visible !== false);
    const now = await listPrizes(t.db, await idOf(slug));
    const listed = OWNER_CORRECTIONS.flatMap((c) => (c.kind === 'prizes' && c.tournament === slug ? c.prizes : []));
    for (const p of old) {
      const row = now.find((x) => x.id === p.id);
      expect(row, p.id).toBeDefined();
      if (!listed.some((x) => x.prizeId === p.id)) expect([row!.category, row!.description, row!.details]).toEqual([p.data.category, p.data.description, p.data.prizeDetails]);
    }
    expect(now).toHaveLength(listed.length || old.length);
  });
}

describe('the published fixtures', () => {
  parity(['pdl-s2', 'wiosenna'], FIXTURES, () => ['pdl-s2', 'wiosenna'].map((s) => join(FIXTURES, s)), [FIXTURES]);
});

describe.skipIf(!CAPTURES)('the four full captures', () => {
  parity(['letnia', 'pdl', 'pdl-s2', 'wiosenna'], CAPTURES ?? '', () => [CAPTURES!], CAPTURES ? [join(CAPTURES, 'published'), FIXTURES] : []);
});
