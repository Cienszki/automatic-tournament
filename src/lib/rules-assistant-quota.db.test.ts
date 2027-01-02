// @vitest-environment node
// What a question costs: a person's allowance counts all tournaments together, like the caps of the
// Gemini key they share.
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
const ask = (uid: string, now = NOON) => consumeRulesAssistantQuota(uid, { db: t.db, now });
const later = (minutes: number) => new Date(NOON.getTime() + minutes * 60_000);

describe('consumeRulesAssistantQuota', () => {
  it('allows a question, says how many are left today, and keeps no user id', async () => {
    expect(await ask('somebody')).toEqual({ allowed: true, remainingToday: QUOTA.userPerDay - 1 });
    expect(JSON.stringify(await t.db.select().from(rateLimits))).not.toContain('somebody');
  });

  it('stops everybody at the cap per minute, for the rest of that minute', async () => {
    for (let i = 0; i < QUOTA.globalPerMinute; i += 1) await ask(`u${i}`);
    expect(await ask('someone')).toEqual({ allowed: false, reason: 'global_minute', retryAfterSec: 30 });
    expect(await ask('someone', later(1))).toMatchObject({ allowed: true });
  });

  it('stops a person at the hour\'s allowance, whatever tournament they ask about', async () => {
    for (let i = 0; i < QUOTA.userPerHour; i += 1) expect(await ask('u1', later(i))).toMatchObject({ allowed: true });
    expect(await ask('u1', later(20))).toEqual({ allowed: false, reason: 'user_hour', retryAfterSec: 39 * 60 + 30 });
    expect(await ask('u2', later(20))).toMatchObject({ allowed: true });
    expect(await ask('u1', later(60))).toMatchObject({ allowed: true });
  });

  it('renews the day when Gemini does, at midnight Pacific time', async () => {
    let asked = 0;
    for (let hour = 0; asked < QUOTA.userPerDay; hour += 1) {
      for (let i = 0; i < QUOTA.userPerHour && asked < QUOTA.userPerDay; i += 1, asked += 1) await ask('u1', later(hour * 60 + i));
    }
    expect(await ask('u1', later(5 * 60))).toMatchObject({ allowed: false, reason: 'user_day' });
    expect(await ask('u1', new Date('2027-01-16T08:05:00Z'))).toMatchObject({ allowed: true });
  });
});
