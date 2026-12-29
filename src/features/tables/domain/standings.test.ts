import { describe, expect, it } from 'vitest';
import { matchRow, played } from '@/features/schedule/testing';
import type { TablesRows } from './rows';
import { tablesData } from './standings';

type TeamStatus = Parameters<typeof tablesData>[1]['teams'][number]['status'];
const IDS = Array.from({ length: 12 }, (_, i) => `t${i + 1}`);
const team = (id: string) => ({ id, name: `Team ${id}`, tag: null, logoUrl: null, slug: id, status: 'verified' as const });

/** PDL S2's stage: one group of twelve, the seeds as their MMR says. */
const rows = (seeds: TablesRows['seeds'], groupA: string[] = []): TablesRows => ({
  stages: [{ id: 'main', kind: 'swiss', position: 1, ranking: null, qualifier: { groupA, advanced: null } }],
  groups: [{ id: 'g', stageId: 'main', name: 'Swiss', position: 1, highlights: [] }],
  groupTeams: IDS.map((teamId) => ({ groupId: 'g', teamId, seed: null })), members: [], seeds,
});

describe('a team that is out of the tournament', () => {
  const stage = { id: 'main', kind: 'round_robin', position: 1, ranking: null, qualifier: null } as TablesRows['stages'][number];
  const ids = ['t1', 't2', 't3'];
  const table = (status: TeamStatus) => tablesData(
    { ...rows([]), stages: [stage], groupTeams: ids.map((teamId) => ({ groupId: 'g', teamId, seed: null })) },
    { teams: ids.map((id) => ({ ...team(id), status: id === 't1' ? status : 'verified' as const })), matches: [
      matchRow({ id: 'm1', groupId: 'g', teamAId: 't1', teamBId: 't2', ...played(2, 0) }), matchRow({ id: 'm2', groupId: 'g', teamAId: 't2', teamBId: 't3', ...played(2, 1) }),
    ] },
  ).tables[0].rows;

  it.each(['banned', 'rejected', 'eliminated', 'warning', 'pending'] as const)('keeps its place and everybody its results: %s', (status) => {
    expect(table(status).map((r) => r.teamId)).toEqual(expect.arrayContaining(ids));
    expect(table(status)).toEqual(table('verified'));
    expect(table(status)[0].teamId).toBe('t1');
  });
});

describe("the qualifier's field", () => {
  it('stands by the seeding MMR, the highest first; without one last, and then by name', () => {
    const seeds = IDS.map((teamId, i) => ({ teamId, mmr: i < 9 ? 20_000 + i * 100 : null }));
    const { qualifier } = tablesData(rows(seeds), { teams: IDS.map((id) => ({ ...team(id), name: { t10: 'Żubr', t11: 'Łoś', t12: 'Lis' }[id] ?? id })), matches: [] });
    expect(qualifier!.field).toEqual(['t9', 't8', 't7', 't6', 't5', 't4', 't3', 't2', 't1', 't12', 't11', 't10']);
    // Nothing is paired yet, so there is nothing to draw.
    expect(qualifier!.view).toBeNull();
  });

  it("gives the seeded four their matches: the organizer's four, else the four best seeds", () => {
    const seeds = IDS.map((teamId, i) => ({ teamId, mmr: 30_000 - i }));
    const matches = [matchRow({ id: 'm', teamAId: 't1', teamBId: 't2', code: 'o1', ...played(2, 0) })];
    const view = (groupA?: string[]) => tablesData(rows(seeds, groupA), { teams: IDS.map(team), matches }).qualifier!.view!;
    expect(view().groupA).toEqual(['t1', 't2', 't3', 't4']);
    expect(view(['t12', 't1', 't2', 't5']).groupA).toEqual(['t1', 't2', 't5', 't12']);
  });
});
