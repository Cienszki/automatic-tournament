// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AppError } from '@/platform/errors/app-errors';
import { opsActor, opsSecret, secretsMatch } from './ops-credential';

const SECRET = 'a'.repeat(40);
const request = (authorization?: string) =>
  new Request('https://x.test/api/platform/ops/invalidate', { method: 'POST', headers: authorization ? { authorization } : {} });

async function outcome(promise: Promise<unknown>): Promise<unknown> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof AppError) return { code: error.code, params: error.params };
    throw error;
  }
}

describe('the ops credential', () => {
  it('does not exist without PLATFORM_OPS_SECRET, or with one too short to be safe', async () => {
    for (const env of [{}, { PLATFORM_OPS_SECRET: '' }, { PLATFORM_OPS_SECRET: 'short' }]) {
      expect(opsSecret(env)).toBeNull();
      expect(await outcome(opsActor(env)(request(`Bearer ${SECRET}`)))).toEqual({ code: 'not_found', params: { kind: 'endpoint' } });
    }
  });

  it('gives the ops system actor for the right secret', async () => {
    expect(await outcome(opsActor({ PLATFORM_OPS_SECRET: SECRET })(request(`Bearer ${SECRET}`)))).toEqual({ kind: 'system', name: 'ops' });
  });

  it('refuses a missing or wrong secret', async () => {
    const auth = opsActor({ PLATFORM_OPS_SECRET: SECRET });
    expect(await outcome(auth(request()))).toEqual({ code: 'unauthenticated', params: { reason: 'missing' } });
    expect(await outcome(auth(request(`Bearer ${'b'.repeat(40)}`)))).toEqual({ code: 'unauthenticated', params: { reason: 'invalid' } });
    expect(await outcome(auth(request(`Bearer ${SECRET}x`)))).toEqual({ code: 'unauthenticated', params: { reason: 'invalid' } });
  });

  it('compares secrets of different lengths without throwing', () => {
    expect(secretsMatch('a', SECRET)).toBe(false);
    expect(secretsMatch(SECRET, SECRET)).toBe(true);
  });
});
