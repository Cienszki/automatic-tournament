// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { teams } from '@/platform/db/schema';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { aMember, aTeam, buildSeed, insertWorld } from '../../../scripts/seed';
import { teamsSeason } from './domain/season';
import { readTeams, TEAMS_READS } from './queries';

describe('readTeams', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    const world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') });
    const first = world.teams.find((team) => team.tournamentId === 'seed-liga')!;
    world.teamMembers.push(
      aMember('seed-liga', { id: 'left-player', teamId: first.id, nickname: 'Gone', steamId64: world.teamMembers.find((m) => m.tournamentId === 'seed-swiss' && m.steamId64)!.steamId64, leftAt: new Date('2026-10-01T00:00:00Z'), leftReason: 'removed' }),
      aMember('seed-liga', { id: 'coach', teamId: first.id, nickname: 'Trener', steamId64: null, kind: 'coach' }),
    );
    world.teams.push(aTeam('seed-liga', { id: 'no-group', name: 'Bez grupy', status: 'banned', banReason: 'SECRET-REASON' }));
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('reads everything of one tournament and nothing of another', async () => {
    const league = await readTeams(t.db, 'seed-liga');
    const swiss = await readTeams(t.db, 'seed-swiss');
    expect([league.teams.length, swiss.teams.length]).toEqual([19, 8]);
    for (const [mine, other] of [[league, swiss], [swiss, league]]) {
      const teams = new Set(mine.teams.map((x) => x.id));
      expect(mine.members.every((m) => teams.has(m.teamId))).toBe(true);
      expect(mine.matches.every((m) => [m.teamAId, m.teamBId].every((id) => id === null || teams.has(id)))).toBe(true);
      expect(mine.groupTeams.every((g) => teams.has(g.teamId))).toBe(true);
      expect(other.teams.some((x) => teams.has(x.id))).toBe(false);
    }
  });

  it('keeps a coach and one who left off the roster, but reads them: they have games and addresses', async () => {
    const rows = await readTeams(t.db, 'seed-liga');
    const names = rows.members.map((m) => m.nickname);
    expect(names).toContain('Gone');
    expect(names).toContain('Trener');
    const season = teamsSeason({ rows, model: null, format: 'league', status: 'active', coaches: true });
    const rosters = [...season.rosters.values()];
    expect(rosters.flat().some((m) => m.nickname === 'Gone' || m.nickname === 'Trener')).toBe(false);
    expect(rosters.every((list) => list.slice(0, 5).map((m) => m.position).join() === 'carry,mid,offlane,soft_support,hard_support')).toBe(true);
  });

  it('takes a stored logo colour that is no colour for a missing one: it goes into the page’s styles', async () => {
    const [first, second] = (await readTeams(t.db, 'seed-swiss')).teams;
    const crest = { logo: 'https://x/a.png', ratio: 1, color: 'hsl(20 60% 50%)', flag: false };
    const set = (id: string, value: unknown) => t.db.update(teams).set({ crest: value as typeof crest }).where(and(eq(teams.tournamentId, 'seed-swiss'), eq(teams.id, id)));
    await set(first.id, crest);
    for (const bad of [{ ...crest, color: 'red;background:url(https://evil.example/x)' }, { ...crest, background: 'url(x)' }, { ...crest, more: 1 }, 'text', []]) {
      await set(second.id, bad);
      const rows = (await readTeams(t.db, 'seed-swiss')).teams;
      expect([rows[0].crest, rows[1].crest]).toEqual([crest, null]);
    }
  });

  it('leaves private data in the database', async () => {
    const text = JSON.stringify(await readTeams(t.db, 'seed-liga'));
    for (const secret of ['SECRET-REASON', 'banReason', 'averageMmr', 'mmrScreenshot', 'captainUserId', 'leftReason', 'email']) expect(text).not.toContain(secret);
  });

  it('returns plain JSON, as the data cache stores it', async () => {
    const rows = await readTeams(t.db, 'seed-liga');
    expect(JSON.parse(JSON.stringify(rows))).toEqual(rows);
  });

  it('runs the same number of statements whatever the number of teams', async () => {
    const spy = vi.spyOn(t.client, 'query');
    for (const id of ['seed-liga', 'seed-swiss']) {
      spy.mockClear();
      await readTeams(t.db, id);
      expect(spy.mock.calls.length).toBe(TEAMS_READS);
    }
    spy.mockRestore();
  });

  it('returns nothing for a tournament that does not exist', async () => {
    expect(await readTeams(t.db, 'nope')).toEqual({ teams: [], members: [], stages: [], groups: [], groupTeams: [], matches: [] });
  });
});
