// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { Conflict, Forbidden, Invalid, NotFound, toErrorResponse, Unauthenticated, Unavailable } from '@/platform/errors/app-errors';
import { errorJson, MAX_BODY_BYTES, parseInput, readJsonBody } from './respond';

const post = (body: string) => new Request('https://x.test/a', { method: 'POST', body });

describe('typed errors as answers', () => {
  it.each([
    [new Unauthenticated('expired'), 401, { code: 'unauthenticated', params: { reason: 'expired' } }],
    [new Forbidden('match.setResult'), 403, { code: 'forbidden', params: { action: 'match.setResult' } }],
    [new NotFound('match', { id: 'm1' }), 404, { code: 'not_found', params: { kind: 'match', id: 'm1' } }],
    [new Invalid('name', 'too_long', { max: 40 }), 400, { code: 'invalid', params: { field: 'name', reason: 'too_long', max: 40 } }],
    [new Conflict('match_completed', { matchId: 'm1' }), 409, { code: 'conflict', params: { reason: 'match_completed', matchId: 'm1' } }],
    [new Unavailable('sign_in_keys'), 503, { code: 'unavailable', params: { service: 'sign_in_keys' } }],
  ])('%s → %i with a code and parameters', (error, status, body) => {
    expect(toErrorResponse(error)).toEqual({ status, body: { error: body } });
  });

  it('answers anything else as internal, with none of its text', async () => {
    const res = errorJson(new Error('secret detail: postgres://u:pw@h/db'), { command: 'test' });
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"error":{"code":"internal","params":{}}}');
  });

  it('never puts words in a body: every value is a code, an id or a number', async () => {
    const res = errorJson(new Invalid('slug', 'taken'), {});
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ error: { code: 'invalid', params: { field: 'slug', reason: 'taken' } } });
  });
});

describe('parseInput', () => {
  const schema = z.object({
    name: z.string().min(1),
    teams: z.array(z.object({ id: z.string() })),
    slug: z.string().refine((s) => s !== 'admin', { params: { reason: 'reserved' } }),
  });

  it('lists every problem by field path and code', () => {
    try {
      parseInput(schema, { name: '', teams: [{ id: 5 }], slug: 'admin' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(Invalid);
      expect((error as Invalid).params.issues).toEqual([
        { field: 'name', reason: 'too_small' },
        { field: 'teams.0.id', reason: 'invalid_type' },
        { field: 'slug', reason: 'reserved' },
      ]);
    }
  });

  it('returns the parsed value', () => {
    expect(parseInput(schema, { name: 'a', teams: [], slug: 'liga' })).toEqual({ name: 'a', teams: [], slug: 'liga' });
  });
});

describe('readJsonBody', () => {
  it('reads JSON, takes an empty body as {}, and refuses the rest with a reason', async () => {
    expect(await readJsonBody(post('{"a":1}'))).toEqual({ a: 1 });
    expect(await readJsonBody(post(''))).toEqual({});
    await expect(readJsonBody(post('{'))).rejects.toMatchObject({ params: { field: 'body', reason: 'not_json' } });
    await expect(readJsonBody(post('x'.repeat(MAX_BODY_BYTES + 1)))).rejects.toMatchObject({ params: { reason: 'too_large' } });
  });
});
