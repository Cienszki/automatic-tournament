// @vitest-environment node
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { groups, stages, teams } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { buildSeed, insertWorld } from '../../../scripts/seed';
import { listTables, TABLES_READS } from './queries';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertWorld(t.db, buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') }));
});
afterAll(() => t.close());

async function statements(call: () => Promise<unknown>): Promise<number> {
  const spy = vi.spyOn(t.client, 'query');
  try { await call(); return spy.mock.calls.length; } finally { spy.mockRestore(); }
}

describe('listTables', () => {
  it('reads the groups and teams of the tournament and nothing of another', async () => {
    for (const id of ['seed-liga', 'seed-grupy']) {
      const rows = await listTables(t.db, id);
      const own = await t.db.select({ id: groups.id }).from(groups).where(eq(groups.tournamentId, id));
      const ownTeams = new Set((await t.db.select({ id: teams.id }).from(teams).where(eq(teams.tournamentId, id))).map((x) => x.id));
      expect(rows.groups.map((g) => g.id).sort()).toEqual(own.map((g) => g.id).sort());
      expect(rows.groupTeams.length).toBeGreaterThan(0);
      expect(rows.groupTeams.every((x) => ownTeams.has(x.teamId))).toBe(true);
      expect(rows.members.every((x) => ownTeams.has(x.teamId))).toBe(true);
    }
  });

  it('is plain JSON and runs the same number of statements whatever the size', async () => {
    const rows = await listTables(t.db, 'seed-liga');
    expect(JSON.parse(JSON.stringify(rows))).toEqual(rows);
    expect(await statements(() => listTables(t.db, 'seed-liga'))).toBe(TABLES_READS);
    expect(await statements(() => listTables(t.db, 'nope'))).toBe(TABLES_READS);
  });

  it("reads a LAN qualifier's seeded four and its pairings, without the rounds' stored tables", async () => {
    const [stage] = (await t.db.select().from(stages)).filter((s) => s.kind === 'swiss');
    const state = {
      rounds: [{ round: 1, pairings: [{ matchId: 'm1', stage: 'A', slot: 'o1', teamAId: 'secret' }], standingsSnapshot: ['large'] }, { round: 2, pairings: [{ matchId: 'm2', stage: 'B' }] }],
      lanQualifier: { groupA: ['a', 'b', 'c', 'd'] },
    } as unknown as typeof stage.state;
    await t.db.update(stages).set({ settings: { ...stage.settings, format: 'lan-qualifier' } as typeof stage.settings, state }).where(eq(stages.id, stage.id));
    const rows = await listTables(t.db, stage.tournamentId);
    expect(rows.stages.find((s) => s.id === stage.id)?.qualifier).toEqual({
      groupA: ['a', 'b', 'c', 'd'], advanced: null, pairings: [{ matchId: 'm1', stage: 'A', slot: 'o1' }, { matchId: 'm2', stage: 'B', slot: null }],
    });
    expect(JSON.stringify(rows)).not.toMatch(/large|secret/);
    expect((await listTables(t.db, 'seed-liga')).stages.every((s) => s.qualifier === null)).toBe(true);
  });
});
