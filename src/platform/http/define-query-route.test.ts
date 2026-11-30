// @vitest-environment node
// defineQueryRoute without a database: public answers (CDN-cacheable or not), the input check, and
// the restricted path with an actor whose platform-scope roles need no read. The database path is
// in src/platform/ops/ops.db.test.ts (the probe).
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { Actor } from '@/platform/auth';
import type { Db } from '@/platform/db';
import { NotFound } from '@/platform/errors/app-errors';
import { defineQueryRoute } from './define-query-route';

const NO_DB = {} as Db;
const get = (query: string, headers: Record<string, string> = {}) => new Request(`https://x.test/api/v1/q?${query}`, { headers });

describe('a public query route', () => {
  const route = defineQueryRoute({
    name: 'test.public',
    input: z.object({ id: z.string().regex(/^[a-z]+$/) }),
    access: { kind: 'public', cdn: { sMaxAge: 300, staleWhileRevalidate: 600 } },
    async query({ input, actor }) {
      if (input.id === 'missing') throw new NotFound('thing', { id: input.id });
      return { id: input.id, actor: actor.kind };
    },
  });

  it('answers anyone, without reading a credential, in a form a CDN may keep', async () => {
    const res = await route.handle(get('id=abc', { authorization: 'Bearer junk' }), { db: NO_DB });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=300, stale-while-revalidate=600');
    expect(await res.json()).toEqual({ id: 'abc', actor: 'anonymous' });
  });

  it('answers bad input and a missing thing with codes that no cache keeps', async () => {
    const bad = await route.handle(get('id=ABC'), { db: NO_DB });
    expect(bad.status).toBe(400);
    expect(bad.headers.get('cache-control')).toBe('no-store');
    expect(await bad.json()).toEqual({ error: { code: 'invalid', params: { field: 'id', reason: 'invalid_string', issues: [{ field: 'id', reason: 'invalid_string' }] } } });
    const missing = await route.handle(get('id=missing'), { db: NO_DB });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: { code: 'not_found', params: { kind: 'thing', id: 'missing' } } });
  });
});

describe('a restricted query route', () => {
  const query = vi.fn(async () => ({ ok: true }));
  const route = defineQueryRoute({
    name: 'test.restricted',
    input: z.object({}),
    access: { kind: 'restricted', action: 'ops.probeDatabase', scope: () => ({ kind: 'platform' }) },
    query,
  });
  const as = (actor: Actor) => ({ db: NO_DB, authenticate: async () => actor });

  it('runs the query for an actor the table allows, privately', async () => {
    const res = await route.handle(get(''), as({ kind: 'system', name: 'ops' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('asks an anonymous caller to sign in, without touching the database or running the query', async () => {
    query.mockClear();
    const untouchable = new Proxy({}, { get() { throw new Error('the database must not be touched'); } }) as Db;
    const res = await route.handle(get(''), { db: untouchable, authenticate: async () => ({ kind: 'anonymous' }) });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: 'unauthenticated', params: { reason: 'missing' } } });
    expect(query).not.toHaveBeenCalled();
  });
});
