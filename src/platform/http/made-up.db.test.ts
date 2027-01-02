// @vitest-environment node
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { rateLimits, type Db } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { configureErrorReporting, resetErrorReporting } from '@/platform/errors';
import { countMadeUp, isMadeUpLimit, MADE_UP_PER_HOUR } from './made-up';

let t: TestDb;
const reported = vi.fn();
beforeAll(async () => { t = await createTestDb(); });
afterAll(() => t.close());
beforeEach(async () => { await t.db.delete(rateLimits); reported.mockClear(); configureErrorReporting(reported); });
afterEach(() => resetErrorReporting());

const visit = () => countMadeUp(() => t.db).then(() => 'stored', (error: unknown) => (isMadeUpLimit(error) ? 'not stored' : 'broken'));

describe('made-up addresses', () => {
  it('are let through up to the hour\'s limit, then fail, and are reported once', async () => {
    for (let i = 0; i < MADE_UP_PER_HOUR; i += 1) expect(await visit()).toBe('stored');
    expect([await visit(), await visit(), await visit()]).toEqual(['not stored', 'not stored', 'not stored']);
    expect(reported).toHaveBeenCalledTimes(1);
  });

  it('are let through again in the next hour', async () => {
    for (let i = 0; i <= MADE_UP_PER_HOUR; i += 1) await visit();
    await t.db.update(rateLimits).set({ expiresAt: sql`now()` });
    expect(await visit()).toBe('stored');
  });

  it('stay a 404 when the database cannot count', async () => {
    await expect(countMadeUp(() => { throw new Error('DATABASE_URL is not set'); })).resolves.toBeUndefined();
    await expect(countMadeUp(() => ({ execute: () => Promise.reject(new Error('down')) }) as unknown as Db)).resolves.toBeUndefined();
  });
});
