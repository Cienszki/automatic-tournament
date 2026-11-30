// @vitest-environment node
// The ops endpoints end to end on PGlite, through their route handlers' code: off without the
// secret (404, nothing read or written), refused with a wrong one, and with the right one the
// invalidation is audited and its tags are invalidated after the commit; the probe answers timings.
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { tags } from '@/platform/cache/tags';
import { auditLog, type Db } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { invalidateTournamentCache } from './invalidate-tournament';
import { databaseProbe } from './probe';

const SECRET = 'x'.repeat(48);

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

let invalidated: string[][];
beforeEach(async () => {
  invalidated = [];
  await t.db.delete(auditLog);
});
afterEach(() => vi.unstubAllEnvs());

const deps = () => ({ db: t.db as Db, invalidate: (list: readonly string[]) => { invalidated.push([...list]); } });
const invalidateRequest = (body: unknown, secret?: string) => new Request('https://x.test/api/platform/ops/invalidate', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(secret ? { authorization: `Bearer ${secret}` } : {}) },
  body: JSON.stringify(body),
});
const probeRequest = (slug: string, secret?: string) => new Request(`https://x.test/api/platform/ops/probe?slug=${slug}`, {
  headers: secret ? { authorization: `Bearer ${secret}` } : {},
});
const audits = () => t.db.select().from(auditLog).where(eq(auditLog.action, 'cache.invalidate'));

describe('POST /api/platform/ops/invalidate', () => {
  it('does not exist without PLATFORM_OPS_SECRET, and reads nothing', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', '');
    const never = new Proxy({}, { get() { throw new Error('the database must not be touched'); } }) as Db;
    const res = await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one' }, SECRET), { db: never, invalidate: () => invalidated.push([]) });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: 'not_found', params: { kind: 'endpoint' } } });
    expect(invalidated).toEqual([]);
  });

  it('refuses a missing or wrong secret, without an audit row or an invalidation', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    for (const secret of [undefined, 'y'.repeat(48)]) {
      const res = await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one' }, secret), deps());
      expect(res.status).toBe(401);
      expect((await res.json()).error.code).toBe('unauthenticated');
    }
    expect(await audits()).toHaveLength(0);
    expect(invalidated).toEqual([]);
  });

  it('invalidates the whole tournament and its slug with the right secret, and audits it', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    const res = await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one' }, SECRET), deps());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ tournamentId: 't-one', change: 'everything', tags: [tags.tournament('t-one'), tags.slug('t-one')] });
    expect(invalidated).toEqual([[tags.tournament('t-one'), tags.slug('t-one')]]);
    const [row] = await audits();
    expect(row).toMatchObject({
      actorUserId: null, tournamentId: 't-one', organizationId: 'org-1', targetKind: 'tournament', targetId: 't-one',
      data: { actor: 'system:ops', change: 'everything', tags: ['t:t-one', 'slug:t-one'] },
    });
  });

  it('invalidates one kind of change, by tournament id too', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one', change: 'teams' }, SECRET), deps());
    await invalidateTournamentCache.handle(invalidateRequest({ tournamentId: 't-two' }, SECRET), deps());
    expect(invalidated).toEqual([[tags.teams('t-one')], [tags.tournament('t-two'), tags.slug('t-two')]]);
  });

  it('answers an unknown tournament and bad input with codes', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    const unknown = await invalidateTournamentCache.handle(invalidateRequest({ slug: 'no-such' }, SECRET), deps());
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: { code: 'not_found', params: { kind: 'tournament', slug: 'no-such' } } });
    const both = await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one', tournamentId: 't-one' }, SECRET), deps());
    expect((await both.json()).error.params).toMatchObject({ field: 'slug', reason: 'slug_or_tournament_id' });
    const badChange = await invalidateTournamentCache.handle(invalidateRequest({ slug: 't-one', change: 'core' }, SECRET), deps());
    expect((await badChange.json()).error.params).toMatchObject({ field: 'change', reason: 'invalid_enum_value' });
    expect(invalidated).toEqual([]);
    expect(await audits()).toHaveLength(0);
  });
});

describe('GET /api/platform/ops/probe', () => {
  it('does not exist without the secret', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', '');
    expect((await databaseProbe.handle(probeRequest('t-one', SECRET), { db: t.db })).status).toBe(404);
  });

  it('refuses a wrong secret', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    expect((await databaseProbe.handle(probeRequest('t-one', 'z'.repeat(40)), { db: t.db })).status).toBe(401);
  });

  it('times a round trip, the slug lookup and a tournament read, uncached', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    const res = await databaseProbe.handle(probeRequest('t-one', SECRET), { db: t.db });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body).toMatchObject({ teams: 2, members: 0, matches: 0 });
    for (const key of ['selectOneMs', 'slugLookupMs', 'tournamentReadMs']) expect(typeof body[key]).toBe('number');
  });

  it('does not find an unknown slug', async () => {
    vi.stubEnv('PLATFORM_OPS_SECRET', SECRET);
    const res = await databaseProbe.handle(probeRequest('no-such', SECRET), { db: t.db });
    expect(res.status).toBe(404);
  });
});
