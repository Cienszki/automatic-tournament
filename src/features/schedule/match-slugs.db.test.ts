// @vitest-environment node
// drizzle/0002 gives the matches that were there before it the slugs that `matchSlugs` would: the
// seed's five formats at several moments, their brackets included, and awkward team names.

import fs from 'fs';
import path from 'path';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { matchSlugs } from './index';
import { buildSeed, insertWorld, type SeedWorld } from '../../../scripts/seed';
import { MIGRATIONS_FOLDER } from '@/platform/db/migrations';
import * as s from '@/platform/db/schema';
import { createTestDb, type TestDb } from '@/platform/db/testing';

const NOW = new Date('2026-11-20T12:00:00.000Z');
/** The migration's statements that fill the column; the column and its index are there already. */
const FILL = fs.readFileSync(path.join(MIGRATIONS_FOLDER, '0002_match_slugs.sql'), 'utf8')
  .split('--> statement-breakpoint').filter((x) => !/^\s*(ALTER TABLE|CREATE UNIQUE INDEX)/.test(x)).join('\n');

let t: TestDb;
beforeAll(async () => { t = await createTestDb(); });
afterAll(() => t?.close());

const awkward = (world: SeedWorld) => {
  const names = ['Łódź 🔥 Ćmy', '🔥🔥', 'Psy', 'Psy!', 'Straße', 'Żółta — Œuvre', 'A vs B', 'B'];
  for (const { id } of world.tournaments) world.teams.filter((x) => x.tournamentId === id).slice(0, 8).forEach((team, i) => { team.name = names[i]; });
  return world;
};

describe('the migration that gives matches their slugs', () => {
  it.each(['playoffs', 'finished', 'matchday'])('agrees with matchSlugs (groups with playoffs at %s)', async (phase) => {
    const world = awkward(buildSeed({ now: NOW, all: true, phases: { 'seed-grupy': phase, 'seed-mmr': phase } }));
    for (const m of world.matches) m.slug = null;
    await insertWorld(t.db, world);
    // The seed has no double bracket: its single one is made into one.
    if (phase === 'finished') {
      await t.client.exec(`update app.matches set bracket_side = 'lower' where tournament_id = 'seed-mmr' and bracket_side = 'upper' and bracket_position = 2`);
    }
    await t.client.exec(FILL);
    for (const { id } of world.tournaments) {
      const of = <T extends typeof s.stages | typeof s.teams | typeof s.matches>(table: T) => t.db.select().from(table as typeof s.matches).where(eq((table as typeof s.matches).tournamentId, id));
      const matches = await of(s.matches);
      const expected = matchSlugs(matches, {
        stages: (await of(s.stages)) as unknown as (typeof s.stages.$inferSelect)[], teams: (await of(s.teams)) as unknown as (typeof s.teams.$inferSelect)[],
      });
      expect(Object.fromEntries(matches.map((m) => [m.id, m.slug])), id).toEqual(Object.fromEntries(expected));
      expect(new Set(matches.map((m) => m.slug)).size).toBe(matches.length);
    }
  }, 60_000);

  it('refuses the same slug twice in one tournament', async () => {
    const [a, b] = await t.db.select().from(s.matches).where(eq(s.matches.tournamentId, 'seed-liga')).limit(2);
    await expect(t.db.update(s.matches).set({ slug: a.slug }).where(eq(s.matches.id, b.id))).rejects.toThrow();
  });
});
