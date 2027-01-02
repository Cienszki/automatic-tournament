// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { Unauthenticated, Unavailable } from '@/platform/errors/app-errors';
import { callerOf } from './caller';

const request = (headers: Record<string, string> = {}) => new Request('https://x.test/', { headers });
const verify = async (token: string) => {
  if (token === 'good') return { userId: 'u1', email: null };
  throw token === 'late' ? new Unauthenticated('expired') : new Unavailable('sign_in_keys');
};

describe('whom a public route\'s limit counts', () => {
  it('is the person, when they are signed in', async () => {
    expect(await callerOf(request({ authorization: 'Bearer good' }), verify)).toEqual({ user: 'u1' });
  });

  it.each([['nobody', {}], ['an expired token', { authorization: 'Bearer late' }], ['Google\'s keys out of reach', { authorization: 'Bearer x' }], ['something else', { authorization: 'Basic x' }]])(
    'is the address with %s', async (_what, headers) => {
      expect(await callerOf(request(headers as Record<string, string>), verify)).toEqual({});
    });
});
