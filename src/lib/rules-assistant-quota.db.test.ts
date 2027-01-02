// @vitest-environment node
// What a question costs: the player's allowance counts per tournament, the caps of the shared
// Gemini key count all tournaments together.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rateLimits } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { consumeRulesAssistantQuota, QUOTA } from './rules-assistant-quota';

let t: TestDb;
beforeAll(async () => { t = await createTestDb(); });
afterAll(() => t.close());
beforeEach(async () => { await t.db.delete(rateLimits); });

/** Noon in Warsaw: half past a minute, so that one minute of questions stays in it. */
const NOON = new Date('2027-01-15T11:00:30Z');
const ask = (uid: string, tournament = 't1', now = NOON) => consumeRulesAssistantQuota(uid, tournament, { db: t.db, now });
const later = (minutes: number) => new Date(NOON.getTime() + minutes * 60_000);

describe('consumeRulesAssistantQuota', () => {
  it('allows a question and says how many are left today', async () => {
    expect(await ask('u1')).toEqual({ allowed: true, remainingToday: QUOTA.userPerDay - 1 });
  });

  it('stops everybody at the cap per minute, for the rest of that minute', async () => {
    for (let i = 0; i < QUOTA.globalPerMinute; i += 1) await ask(`u${i}`, `t${i}`);
    expect(await ask('someone', 'elsewhere')).toEqual({ allowed: false, reason: 'global_minute', retryAfterSec: 30 });
    expect(await ask('someone', 'elsewhere', later(1))).toMatchObject({ allowed: true });
  });

  it('stops a player at the hour\'s allowance in one tournament, not in another', async () => {
    for (let i = 0; i < QUOTA.userPerHour; i += 1) expect(await ask('u1', 't1', later(i))).toMatchObject({ allowed: true });
    expect(await ask('u1', 't1', later(20))).toEqual({ allowed: false, reason: 'user_hour', retryAfterSec: 39 * 60 + 30 });
    expect(await ask('u1', 't2', later(20))).toMatchObject({ allowed: true });
    expect(await ask('u1', 't1', later(60))).toMatchObject({ allowed: true });
  });

  it('renews the day when Gemini does, at midnight Pacific time', async () => {
    let asked = 0;
    for (let hour = 0; asked < QUOTA.userPerDay; hour += 1) {
      for (let i = 0; i < QUOTA.userPerHour && asked < QUOTA.userPerDay; i += 1, asked += 1) await ask('u1', 't1', later(hour * 60 + i));
    }
    expect(await ask('u1', 't1', later(5 * 60))).toMatchObject({ allowed: false, reason: 'user_day' });
    expect(await ask('u1', 't1', new Date('2027-01-16T08:05:00Z'))).toMatchObject({ allowed: true });
  });
});
