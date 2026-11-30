// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/platform/errors/app-errors';
import { createUploadAddresses, type SignWriteRequest } from './upload';

const NOW = new Date('2026-11-30T12:00:00.000Z');

function addresses() {
  const sign = vi.fn(async (r: SignWriteRequest) => `https://storage.test/${r.path}?sig=1`);
  return { sign, uploadAddress: createUploadAddresses(sign, () => NOW) };
}

async function refusal(promise: Promise<unknown>) {
  try {
    await promise;
    return 'accepted';
  } catch (error) {
    if (error instanceof AppError) return { code: error.code, params: error.params };
    throw error;
  }
}

describe('upload addresses', () => {
  it('signs one PUT to a fresh path under the team, with the type and size limit', async () => {
    const { sign, uploadAddress } = addresses();
    const address = await uploadAddress({ kind: 'teamLogo', tournamentId: 't-one', ownerId: 'team-a', contentType: 'image/png', bytes: 5000 });
    expect(address.path).toMatch(/^platform\/tournaments\/t-one\/teams\/team-a\/[A-Za-z0-9]{20}\.png$/);
    expect(address).toMatchObject({
      method: 'PUT',
      headers: { 'Content-Type': 'image/png', 'x-goog-content-length-range': '0,2000000' },
      expiresAt: '2026-11-30T12:10:00.000Z',
    });
    expect(sign).toHaveBeenCalledWith({ path: address.path, contentType: 'image/png', maxBytes: 2_000_000, expiresAt: new Date('2026-11-30T12:10:00.000Z') });
    const again = await uploadAddress({ kind: 'teamLogo', tournamentId: 't-one', ownerId: 'team-a', contentType: 'image/png', bytes: 5000 });
    expect(again.path).not.toBe(address.path);
  });

  it('refuses a type, a size or an id the kind does not allow, without signing', async () => {
    const { sign, uploadAddress } = addresses();
    const base = { kind: 'teamLogo' as const, tournamentId: 't-one', ownerId: 'team-a', contentType: 'image/png', bytes: 5000 };
    expect(await refusal(uploadAddress({ ...base, contentType: 'image/svg+xml' }))).toMatchObject({ code: 'invalid', params: { field: 'contentType', reason: 'not_allowed' } });
    expect(await refusal(uploadAddress({ ...base, bytes: 2_000_001 }))).toMatchObject({ params: { field: 'bytes', reason: 'too_large', maxBytes: 2_000_000 } });
    expect(await refusal(uploadAddress({ ...base, bytes: 0 }))).toMatchObject({ params: { field: 'bytes', reason: 'not_positive' } });
    expect(await refusal(uploadAddress({ ...base, ownerId: '../other' }))).toMatchObject({ params: { field: 'ownerId', reason: 'malformed' } });
    expect(sign).not.toHaveBeenCalled();
  });
});
