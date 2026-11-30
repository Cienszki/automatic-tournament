// @vitest-environment node
// defineCommand end to end on PGlite, with a command made for the test (renaming a team): the
// allowed role succeeds and writes the audit row; other roles, bad input, a team of another
// tournament and an anonymous caller are refused without a write; a failure anywhere before the
// commit leaves no trace, the audit row included; tags are invalidated only after the commit.
import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ANONYMOUS, type Actor } from '@/platform/auth/actor';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { tagsForChange } from '@/platform/cache/changes';
import { tags } from '@/platform/cache/tags';
import { auditLog, jobs, scoped, teams, type Db } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { configureErrorReporting, resetErrorReporting, type ErrorReport } from '@/platform/errors/error-reporting';
import { defineCommand, type CommandDeps, type CommandOutcome, type JobRequest } from './define-command';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

const renameTeam = defineCommand({
  name: 'team.rename',
  action: 'team.editRoster',
  input: z.object({
    tournamentId: z.string().min(1),
    teamId: z.string().min(1),
    name: z.string().min(1).max(40),
    /** Test switches: fail after the write, or enqueue a job that cannot be stored. */
    failAfterWrite: z.boolean().optional(),
    badJob: z.boolean().optional(),
    claimActor: z.boolean().optional(),
  }),
  scope: (input) => ({ kind: 'team', tournamentId: input.tournamentId, teamId: input.teamId }),
  async handler({ tx, input }): Promise<CommandOutcome<{ teamId: string; name: string }>> {
    const [before] = await scoped(tx, input.tournamentId).select({ name: teams.name }).from(teams, eq(teams.id, input.teamId));
    await scoped(tx, input.tournamentId).update(teams, { name: input.name }, eq(teams.id, input.teamId));
    if (input.failAfterWrite) throw new Error('the handler failed after writing');
    if (input.claimActor) {
      return { result: { teamId: input.teamId, name: input.name }, audit: { targetKind: 'team', targetId: input.teamId, data: { actor: 'system:ops' } } };
    }
    const queued: JobRequest[] = [{ type: 'team.renamed', payload: { teamId: input.teamId }, dedupeKey: `team-renamed:${input.teamId}` }];
    // A BigInt cannot be written as JSON: the insert fails after the audit row is written.
    if (input.badJob) queued.push({ type: 'broken', payload: { n: BigInt(1) as unknown as number } });
    return {
      result: { teamId: input.teamId, name: input.name },
      audit: { targetKind: 'team', targetId: input.teamId, data: { from: before.name, to: input.name } },
      invalidate: tagsForChange(input.tournamentId, 'teams'),
      jobs: queued,
    };
  },
});

/** The database, watched: counts commits, so an invalidation can tell whether it came after one. */
function watched(db: Db) {
  const state = { commits: 0, invalidations: [] as { tags: readonly string[]; commitsBefore: number }[] };
  const proxy = new Proxy(db, {
    get(target, prop, receiver) {
      if (prop !== 'transaction') return Reflect.get(target, prop, receiver);
      return async (...args: Parameters<Db['transaction']>) => {
        const result = await target.transaction(...args);
        state.commits++;
        return result;
      };
    },
  });
  const deps: Partial<CommandDeps> = {
    db: proxy,
    invalidate: (list) => { state.invalidations.push({ tags: list, commitsBefore: state.commits }); },
    authenticate: async (request) => {
      const userId = request.headers.get('x-test-user');
      return userId ? { kind: 'user', userId } : ANONYMOUS;
    },
  };
  return { deps, state };
}

const post = (body: unknown, userId?: string) => new Request('https://x.test/api/v1/teams/rename', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(userId ? { 'x-test-user': userId } : {}) },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

const teamName = async (tournamentId: string, id: string) =>
  (await scoped(t.db, tournamentId).select({ name: teams.name }).from(teams, eq(teams.id, id)))[0]?.name;
const auditRows = () => t.db.select().from(auditLog).where(eq(auditLog.action, 'team.rename'));
const jobRows = () => t.db.select().from(jobs).where(and(eq(jobs.tournamentId, 't-one')));

beforeEach(async () => {
  await t.db.delete(auditLog);
  await t.db.delete(jobs);
  await scoped(t.db, 't-one').update(teams, { name: 'Drużyna A' }, eq(teams.id, 'team-a'));
});

describe('defineCommand', () => {
  it('lets the captain rename the team, writes the audit row and the job, then invalidates', async () => {
    const { deps, state } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Nowa nazwa' }, 'captain-a'), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ teamId: 'team-a', name: 'Nowa nazwa' });
    expect(await teamName('t-one', 'team-a')).toBe('Nowa nazwa');
    const [row] = await auditRows();
    expect(row).toMatchObject({
      actorUserId: 'captain-a', tournamentId: 't-one', organizationId: 'org-1', action: 'team.rename',
      targetKind: 'team', targetId: 'team-a', reason: null,
      data: { actor: 'user', from: 'Drużyna A', to: 'Nowa nazwa' },
    });
    expect((await jobRows()).map((j) => [j.type, j.status, j.dedupeKey])).toEqual([['team.renamed', 'waiting', 'team-renamed:team-a']]);
    expect(state.invalidations).toEqual([{ tags: [tags.teams('t-one')], commitsBefore: 1 }]);
  });

  it('does not add a second waiting job with the same dedupe key', async () => {
    const { deps } = watched(t.db);
    await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Raz' }, 'captain-a'), deps);
    await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Dwa' }, 'captain-a'), deps);
    expect(await jobRows()).toHaveLength(1);
    expect(await auditRows()).toHaveLength(2);
  });

  it.each([
    ['another captain', 'captain-x'],
    ['a caster', 'caster'],
    ['an owner of another organization', 'other-owner'],
  ])('refuses %s with a code, before any write', async (_label, userId) => {
    const { deps, state } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Przejęta' }, userId), deps);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: 'forbidden', params: { action: 'team.editRoster' } } });
    expect(await teamName('t-one', 'team-a')).toBe('Drużyna A');
    expect(await auditRows()).toHaveLength(0);
    expect(state.invalidations).toEqual([]);
  });

  it('lets the tournament admin act for the captain', async () => {
    const { deps } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Od admina' }, 't-admin'), deps);
    expect(res.status).toBe(200);
  });

  it('asks an anonymous caller to sign in', async () => {
    const { deps } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'X' }), deps);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: 'unauthenticated', params: { reason: 'missing' } } });
  });

  it('refuses bad input with the field and a reason code, never zod\'s text', async () => {
    const { deps } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: '' }, 'captain-a'), deps);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: 'invalid', params: { field: 'name', reason: 'too_small', issues: [{ field: 'name', reason: 'too_small' }] } },
    });
    const notJson = await renameTeam.handle(post('{name:', 'captain-a'), deps);
    expect(await notJson.json()).toEqual({ error: { code: 'invalid', params: { field: 'body', reason: 'not_json' } } });
  });

  it('does not find a team of another tournament, even for its own captain', async () => {
    const { deps } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-x', name: 'Obca' }, 'captain-x'), deps);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: 'not_found', params: { kind: 'team', id: 'team-x' } } });
    expect(await teamName('t-two', 'team-x')).toBe('Drużyna X');
  });

  it('rolls back the write when the handler fails, and answers without the error\'s text', async () => {
    const { deps, state } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Zła', failAfterWrite: true }, 'captain-a'), deps);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: { code: 'internal', params: {} } });
    expect(await teamName('t-one', 'team-a')).toBe('Drużyna A');
    expect(await auditRows()).toHaveLength(0);
    expect(state.invalidations).toEqual([]);
  });

  it('rolls back the change and the audit row when a later step of the transaction fails', async () => {
    const { deps, state } = watched(t.db);
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Bez joba', badJob: true }, 'captain-a'), deps);
    expect(res.status).toBe(500);
    expect(await teamName('t-one', 'team-a')).toBe('Drużyna A');
    expect(await auditRows()).toHaveLength(0);
    expect(await jobRows()).toHaveLength(0);
    expect(state.invalidations).toEqual([]);
  });

  it('runs for a known actor without a request, throwing the typed errors', async () => {
    const { deps } = watched(t.db);
    const captain: Actor = { kind: 'user', userId: 'captain-a' };
    await expect(renameTeam.execute(captain, { tournamentId: 't-one', teamId: 'team-a', name: 'Z joba' }, deps)).resolves.toEqual({
      teamId: 'team-a', name: 'Z joba',
    });
    await expect(renameTeam.execute({ kind: 'user', userId: 'nobody' }, { tournamentId: 't-one', teamId: 'team-a', name: 'Nie' }, deps))
      .rejects.toMatchObject({ code: 'forbidden' });
  });

  it('refuses an anonymous caller before opening the database or resolving the scope', async () => {
    const scope = vi.fn(() => ({ kind: 'tournament' as const, tournamentId: 't-one' }));
    const command = defineCommand({
      name: 'test.touch', action: 'tournament.edit', input: z.object({}), scope,
      handler: async () => ({ result: {}, audit: { targetKind: 'tournament', targetId: 't-one' } }),
    });
    const untouchable = new Proxy({}, { get() { throw new Error('the database must not be touched'); } }) as Db;
    const res = await command.handle(post({}), { db: untouchable, authenticate: async () => ANONYMOUS });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: 'unauthenticated', params: { reason: 'missing' } } });
    await expect(command.execute(ANONYMOUS, {}, { db: untouchable })).rejects.toMatchObject({ code: 'unauthenticated' });
    expect(scope).not.toHaveBeenCalled();
  });

  it('records the actor itself, whatever the handler puts under `actor`', async () => {
    const { deps } = watched(t.db);
    await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Podszyty', claimActor: true }, 'captain-a'), deps);
    const [row] = await auditRows();
    expect(row.data).toEqual({ actor: 'user' });
    expect(row.actorUserId).toBe('captain-a');
  });
});

describe('a failing invalidation after the commit', () => {
  const reports: ErrorReport[] = [];
  beforeEach(() => { configureErrorReporting((report) => reports.push(report)); });
  afterEach(() => { resetErrorReporting(); reports.length = 0; });

  it('keeps the committed answer and reports the failure with the tags', async () => {
    const { deps } = watched(t.db);
    const failing = { ...deps, invalidate: () => { throw new Error('revalidateTag failed'); } };
    const res = await renameTeam.handle(post({ tournamentId: 't-one', teamId: 'team-a', name: 'Zapisana' }, 'captain-a'), failing);
    expect(res.status).toBe(200);
    expect(await teamName('t-one', 'team-a')).toBe('Zapisana');
    expect(await auditRows()).toHaveLength(1);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ message: 'revalidateTag failed', context: { command: 'team.rename', tags: [tags.teams('t-one')] } });
  });
});
