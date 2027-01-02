// @vitest-environment node
// The limiter on a real PostgreSQL engine: counting, the window, requests at the same moment,
// expired rows, headers a visitor invents, and a database that is down.
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rateLimits, type Db } from '@/platform/db';
import { createServerDb, createTestDb, realPostgresUrl, type TestDb } from '@/platform/db/testing';
import { checkRateLimit, countRequest, takeFromAll, type Allowance, type RateLimit, type RateLimitSubject } from './rate-limit';

let t: TestDb;
beforeAll(async () => { t = await createTestDb(); });
afterAll(() => t.close());
beforeEach(async () => { await t.db.delete(rateLimits); });

const VERCEL = { VERCEL: '1' };
const rule = (over: Partial<RateLimit> = {}): RateLimit => ({ name: 'test', limit: 3, windowMs: 60_000, message: 'Za dużo.', ...over });
const request = (address = '203.0.113.7', more: Record<string, string> = {}) =>
  ({ headers: new Headers({ 'x-vercel-forwarded-for': address, ...more }) });
const ask = (r: RateLimit, from = request(), subject: RateLimitSubject = {}, deps = {}) =>
  checkRateLimit(from, r, subject, { db: () => t.db, env: VERCEL, ...deps });
const statuses = async (n: number, one: (i: number) => Promise<Response | null>) => {
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push((await one(i))?.status ?? 200);
  return out;
};

describe('checkRateLimit', () => {
  it('lets the limit through and refuses the next one with the message and the headers', async () => {
    expect(await statuses(3, () => ask(rule()))).toEqual([200, 200, 200]);
    const refused = (await ask(rule()))!;
    expect(refused.status).toBe(429);
    const body = await refused.json() as { error: string; retryAfter: number };
    expect(body.error).toBe('Za dużo.');
    expect(body.retryAfter).toBeGreaterThan(50);
    expect(body.retryAfter).toBeLessThanOrEqual(60);
    expect(refused.headers.get('Retry-After')).toBe(String(body.retryAfter));
    expect(refused.headers.get('X-RateLimit-Limit')).toBe('3');
    expect(refused.headers.get('X-RateLimit-Remaining')).toBe('0');
  });

  it('starts over when the window has ended', async () => {
    await statuses(4, () => ask(rule()));
    await t.db.update(rateLimits).set({ expiresAt: sql`now() - interval '1 second'` });
    expect(await ask(rule())).toBeNull();
    const [row] = await t.db.select().from(rateLimits);
    expect(row.count).toBe(1);
    expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now() + 50_000);
  });

  it('counts every one of many requests at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 25 }, () => ask(rule({ limit: 10 }))));
    expect(answers.filter((a) => a === null)).toHaveLength(10);
    const [row] = await t.db.select().from(rateLimits);
    expect(row.count).toBe(25);
  });

  it('counts each address, limit, user and tournament for itself', async () => {
    await statuses(3, () => ask(rule()));
    expect((await ask(rule()))?.status).toBe(429);
    expect(await ask(rule(), request('203.0.113.8'))).toBeNull();
    expect(await ask(rule({ name: 'other' }))).toBeNull();
    expect(await ask(rule(), request(), { user: 'u1' })).toBeNull();
    expect(await ask(rule(), request(), { user: 'u1', tournamentId: 't1' })).toBeNull();
    expect(await t.db.$count(rateLimits)).toBe(5);
  });

  it('is not fooled by invented headers: a new one for each request opens no new bucket', async () => {
    const invented = (i: number) => request('203.0.113.7', {
      'x-forwarded-for': `198.51.100.${i}`, 'x-real-ip': `198.51.100.${i}`, 'x-visitor-address': `198.51.100.${i}`, 'x-visitor-proxy': 'guess',
    });
    expect(await statuses(5, (i) => ask(rule(), invented(i)))).toEqual([200, 200, 200, 429, 429]);
    expect(await t.db.$count(rateLimits)).toBe(1);
  });

  it('follows a user from address to address', async () => {
    expect(await statuses(4, (i) => ask(rule(), request(`203.0.113.${i}`), { user: 'u1' }))).toEqual([200, 200, 200, 429]);
  });

  // Behind dota2inhouse.pl all visitors come from the community site's servers until it passes their addresses on.
  it('allows more where an address may be everybody\'s, and never more to one person', async () => {
    const r = rule({ shared: 5 });
    const SECRET = 'a-secret-of-at-least-thirty-two-characters';
    expect(await statuses(6, () => ask(r))).toEqual([200, 200, 200, 200, 200, 429]);
    expect((await ask(r))!.headers.get('X-RateLimit-Limit')).toBe('5');
    expect(await statuses(6, () => ask(r, { headers: new Headers() }))).toEqual([200, 200, 200, 200, 200, 429]);
    expect(await statuses(4, () => ask(r, request(), { user: 'u1' }))).toEqual([200, 200, 200, 429]);
    // With the secret set here, an address is one visitor's: proven by the site in front, or connected directly.
    const env = { ...VERCEL, VISITOR_PROXY_SECRET: SECRET };
    const proven = request('203.0.113.99', { 'x-visitor-address': '198.51.100.7', 'x-visitor-proxy': SECRET });
    expect(await statuses(4, () => ask(r, proven, {}, { env }))).toEqual([200, 200, 200, 429]);
    expect(await statuses(4, () => ask(r, request('203.0.113.50'), {}, { env }))).toEqual([200, 200, 200, 429]);
  });

  it('keeps no address and no user id in the table', async () => {
    await ask(rule());
    await ask(rule(), request(), { user: 'somebody' });
    const rows = JSON.stringify(await t.db.select().from(rateLimits));
    expect(rows).not.toContain('203.0.113.7');
    expect(rows).not.toContain('somebody');
  });

  it('removes expired rows as it goes, a few for each request', async () => {
    await t.db.insert(rateLimits).values(Array.from({ length: 12 }, (_, i) => ({
      bucket: `old:${i}`, windowStart: new Date(0), count: 1, expiresAt: new Date(1000 * i),
    })));
    await t.db.insert(rateLimits).values({ bucket: 'running', windowStart: new Date(), count: 1, expiresAt: new Date(Date.now() + 60_000) });
    await statuses(3, () => ask(rule()));
    const left = (await t.db.select({ bucket: rateLimits.bucket }).from(rateLimits)).map((r) => r.bucket);
    expect(left).toHaveLength(2);
    expect(left).toContain('running');
  });

  describe('when the database is down', () => {
    const down = { db: (): Db => { throw new Error('DATABASE_URL is not set'); } };

    it('lets visitors through, and still counts in this instance', async () => {
      const r = rule({ name: 'down' });
      expect(await statuses(5, () => ask(r, request(), {}, down))).toEqual([200, 200, 200, 429, 429]);
      expect(await ask(r, request(), {}, { ...down, now: () => Date.now() + 61_000 })).toBeNull();
    });

    it('does not wait for ever for an answer', async () => {
      const silent = { db: () => ({ execute: () => new Promise(() => {}) }) as unknown as Db };
      const start = Date.now();
      expect(await ask(rule({ name: 'silent' }), request(), {}, silent)).toBeNull();
      expect(Date.now() - start).toBeLessThan(4_000);
    });
  });
});

describe('takeFromAll', () => {
  const ends = new Date(Date.now() + 60_000);
  const all = (shared: number, mine: number, who = 'u1'): Allowance<'shared' | 'mine'>[] => [
    { reason: 'shared', bucket: 'shared', limit: shared, endsAt: ends },
    { reason: 'mine', bucket: `mine:${who}`, limit: mine, endsAt: ends },
  ];

  it('takes one from each, and names the one that is used up', async () => {
    expect(await takeFromAll(all(5, 2), t.db)).toEqual({ taken: true, left: { shared: 4, mine: 1 } });
    await takeFromAll(all(5, 2), t.db);
    expect(await takeFromAll(all(5, 2), t.db)).toEqual({ taken: false, reason: 'mine' });
  });

  it('charges nothing for a request it refuses', async () => {
    for (let i = 0; i < 4; i += 1) await takeFromAll(all(3, 1), t.db);
    // One question by u1 was answered and three refused: two of the shared three are left.
    expect(await takeFromAll(all(3, 1, 'u2'), t.db)).toMatchObject({ left: { shared: 1 } });
  });

  it('never gives more than there is to requests at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 12 }, (_, i) => takeFromAll(all(5, 10, `u${i}`), t.db)));
    expect(answers.filter((a) => a.taken)).toHaveLength(5);
  });

  it('throws without the database, so that nothing is spent uncounted', async () => {
    const db = { transaction: () => Promise.reject(new Error('down')) } as unknown as Db;
    await expect(takeFromAll(all(5, 5), db)).rejects.toThrow('down');
  });
});

// PGlite has one connection, so requests there wait in line by themselves. Here they really meet.
describe.skipIf(!realPostgresUrl())('on a PostgreSQL server with ten connections', () => {
  let db: Db;
  let close = async () => {};
  beforeAll(async () => { ({ db, close } = await createServerDb(realPostgresUrl()!, 10)); }, 60_000);
  afterAll(() => close());

  it('counts two hundred requests at the same moment, each with its own number', async () => {
    await db.insert(rateLimits).values(Array.from({ length: 300 }, (_, i) => ({
      bucket: `old:${i}`, windowStart: new Date(0), count: 1, expiresAt: new Date(1000),
    })));
    const counted = await Promise.all(Array.from({ length: 200 }, () => countRequest(db, 'race', 60_000)));
    expect(counted.map((c) => c.count).sort((a, b) => a - b)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
    expect(await db.$count(rateLimits)).toBe(1);
  });

  it('starts one new window, not several, when a full one ends', async () => {
    await db.insert(rateLimits).values({ bucket: 'ended', windowStart: new Date(0), count: 99, expiresAt: new Date(1000) });
    const counted = await Promise.all(Array.from({ length: 50 }, () => countRequest(db, 'ended', 60_000)));
    expect(Math.max(...counted.map((c) => c.count))).toBe(50);
  });

  it('never gives more than there is, and does not lock up', async () => {
    const endsAt = new Date(Date.now() + 60_000);
    const answers = await Promise.all(Array.from({ length: 100 }, (_, i) => takeFromAll([
      { reason: 'shared', bucket: 'shared', limit: 30, endsAt },
      { reason: 'mine', bucket: `mine:${i % 20}`, limit: 2, endsAt },
    ], db)));
    expect(answers.filter((a) => a.taken)).toHaveLength(30);
  });
});
