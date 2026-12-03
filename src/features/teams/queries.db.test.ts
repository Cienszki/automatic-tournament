// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { teamMembers } from '@/platform/db';
import { aMember, aTeam, buildSeed, insertWorld } from '../../../scripts/seed';
import { listTeams, TEAM_LIST_READS, teamExists } from './queries';

describe('listTeams', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    const world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') });
    // A player who left, and a coach, on the first league team.
    const first = world.teams.find((team) => team.tournamentId === 'seed-liga')!;
    world.teamMembers.push(
      aMember('seed-liga', { id: 'left-player', teamId: first.id, nickname: 'Gone', steamId64: world.teamMembers.find((m) => m.steamId64)!.steamId64, leftAt: new Date('2026-10-01T00:00:00Z') }),
      aMember('seed-liga', { id: 'coach', teamId: first.id, nickname: 'Trener', kind: 'coach' }),
    );
    world.teams.push(aTeam('seed-liga', { id: 'no-group', name: 'Bez grupy' }));
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('lists every team of the tournament and no team of another', async () => {
    const list = await listTeams(t.db, 'seed-liga');
    expect(list).toHaveLength(19);
    const swiss = await listTeams(t.db, 'seed-swiss');
    expect(swiss).toHaveLength(8);
    const swissIds = new Set(swiss.map((team) => team.id));
    expect(list.some((team) => swissIds.has(team.id))).toBe(false);
  });

  it('gives each team its group and current roster, without players who left', async () => {
    const list = await listTeams(t.db, 'seed-liga');
    for (const team of list.filter((x) => x.id !== 'no-group')) {
      expect(team.group).toBeTruthy();
      expect(team.players.map((p) => p.position)).toEqual(['carry', 'mid', 'offlane', 'soft_support', 'hard_support']);
    }
    const nicknames = list.flatMap((team) => team.players.map((p) => p.nickname));
    expect(nicknames).not.toContain('Gone');
    expect(nicknames).not.toContain('Trener');
    expect(list.find((x) => x.id === 'no-group')).toMatchObject({ group: null, players: [], form: [] });
  });

  // That the places are the standings' own is checked on the imported tournaments
  // (src/app/[tournamentSlug]/parity.db.test.ts).
  it('gives each team its place in its group and its latest results', async () => {
    const list = await listTeams(t.db, 'seed-liga');
    const byGroup = new Map<string, number[]>();
    for (const x of list) if (x.group) byGroup.set(x.group.name, [...(byGroup.get(x.group.name) ?? []), x.group.place!]);
    expect(byGroup.size).toBeGreaterThan(1);
    for (const places of byGroup.values()) {
      expect(Math.min(...places)).toBe(1);
      expect(Math.max(...places)).toBeLessThanOrEqual(places.length);
    }
    expect(list.filter((x) => x.group).every((x) => x.form.length > 1 && x.form.length <= 5)).toBe(true);
  });

  it('shows no place before the first result', async () => {
    const world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), phases: { 'seed-liga': 'registration' }, only: ['seed-liga'] });
    const fresh = await createTestDb();
    try {
      await insertWorld(fresh.db, world);
      const list = await listTeams(fresh.db, 'seed-liga');
      expect(list.every((x) => !x.group || x.group.place === null)).toBe(true);
    } finally {
      await fresh.close();
    }
  });

  it('returns plain JSON, as the data cache stores it', async () => {
    const list = await listTeams(t.db, 'seed-liga');
    expect(JSON.parse(JSON.stringify(list))).toEqual(list);
  });

  it('runs the same number of statements whatever the number of teams', async () => {
    const spy = vi.spyOn(t.client, 'query');
    await listTeams(t.db, 'seed-liga');
    const big = spy.mock.calls.length;
    spy.mockClear();
    await listTeams(t.db, 'seed-swiss');
    const small = spy.mock.calls.length;
    spy.mockRestore();
    expect(big).toBe(TEAM_LIST_READS);
    expect(small).toBe(TEAM_LIST_READS);
  });

  it('finds a team only in its own tournament, in one statement', async () => {
    const [own] = await listTeams(t.db, 'seed-swiss');
    const spy = vi.spyOn(t.client, 'query');
    expect(await teamExists(t.db, 'seed-swiss', own.id)).toBe(true);
    expect(spy.mock.calls.length).toBe(1);
    spy.mockRestore();
    expect(await teamExists(t.db, 'seed-liga', own.id)).toBe(false);
    expect(await teamExists(t.db, 'seed-swiss', 'nope')).toBe(false);
  });

  it('returns an empty list for a tournament that does not exist', async () => {
    expect(await listTeams(t.db, 'nope')).toEqual([]);
    const members = await t.db.select().from(teamMembers).where(eq(teamMembers.tournamentId, 'nope'));
    expect(members).toEqual([]);
  });
});
