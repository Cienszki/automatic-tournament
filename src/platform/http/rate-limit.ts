// Limits on how often something may be asked, counted in `app.rate_limits` (ADR-12), so all server
// instances count together and a restart forgets nothing.
//
//   const limited = await checkRateLimit(request, { name: 'steam-validate', limit: 10, windowMs: 600_000, message });
//   if (limited) return limited;
//
// A route that anybody may call is limited by address (client-address.ts). Where the caller is
// known, pass `user` (`callerOf`): an address may be shared by a household, or by everybody behind a proxy.
//
// When the database does not answer, `checkRateLimit` must not take the route down with it: the
// instance counts for itself until the database is back. What costs money per call is guarded by
// `takeFromAll`, which throws then: without the count there is no allowance, so the call is not made.

import 'server-only';
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { getDb, type Db } from '@/platform/db';
import { log } from '@/platform/log';
import { clientAddress, isOneVisitors } from './client-address';

export interface RateLimit {
  /** What is limited, in kebab case; the first part of the bucket's name. */
  name: string;
  /** Requests allowed in one window. The window starts with the first of them. */
  limit: number;
  /** Requests allowed to an address that may be many people's (client-address.ts); without it, `limit`. */
  shared?: number;
  windowMs: number;
  /** What a refused caller reads. */
  message?: string;
}

/** Whom the limit counts. Without `user`, the address the request came from. */
export interface RateLimitSubject {
  user?: string;
  /** Only an id the server has checked: a made-up one would open a fresh bucket. */
  tournamentId?: string;
}

export interface RateLimitDeps {
  db?: () => Db;
  env?: Record<string, string | undefined>;
  now?: () => number;
}

/** How long a limit waits for the database before it goes on without it. */
const PATIENCE_MS = 2_000;
/** Expired rows removed per request. Each request adds at most one, so they cannot pile up. */
const SWEEP = 5;

interface Counted { count: number; retryAfterSec: number }

/** Whoever a bucket counts is hashed: the table then holds no address and no user id. */
const hashed = (who: string): string => createHash('sha256').update(who).digest('hex').slice(0, 32);

/** A user's part of a bucket's name, for a caller of `takeFromAll`, which names its own buckets. */
export const userKey = (user: string): string => hashed(`user:${user}`);

function bucketName(name: string, subject: RateLimitSubject, address: string | null): string {
  const who = subject.user ? userKey(subject.user) : hashed(`address:${address ?? 'unknown'}`);
  return [name, ...(subject.tournamentId ? [subject.tournamentId] : []), who].join(':');
}

/** postgres.js answers with the rows; PGlite (tests) with an object around them. */
function rowsOf<T>(answer: unknown): T[] {
  return (Array.isArray(answer) ? answer : (answer as { rows: unknown[] }).rows) as T[];
}

/**
 * Counts one request and says how many the window holds now. One statement: PostgreSQL locks the
 * bucket's row, so requests at the same moment are counted one after the other and none is lost.
 * The clock is the database's, the same for every instance.
 */
export async function countRequest(db: Db, bucket: string, windowMs: number): Promise<Counted> {
  const ends = sql`now() + ${windowMs} * interval '1 millisecond'`;
  const [counted] = rowsOf<Counted>(await db.execute(sql`
    with swept as (
      delete from app.rate_limits where bucket in (
        select bucket from app.rate_limits where expires_at < now() and bucket <> ${bucket}
        order by expires_at limit ${SWEEP} for update skip locked
      )
    )
    insert into app.rate_limits as r (bucket, window_start, count, expires_at)
    values (${bucket}, now(), 1, ${ends})
    on conflict (bucket) do update set
      count = case when r.expires_at <= now() then 1 else r.count + 1 end,
      window_start = case when r.expires_at <= now() then excluded.window_start else r.window_start end,
      expires_at = case when r.expires_at <= now() then excluded.expires_at else r.expires_at end
    returning count, greatest(1, ceil(extract(epoch from expires_at - now())))::int as "retryAfterSec"`));
  return { count: Number(counted.count), retryAfterSec: Number(counted.retryAfterSec) };
}

async function withPatience<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer in ${PATIENCE_MS} ms`)), PATIENCE_MS);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** This instance's own counts, used only while the database is away. */
const here = new Map<string, { count: number; endsAt: number }>();
const HERE_MAX = 5_000;

function countHere(bucket: string, windowMs: number, now: number): Counted {
  const known = here.get(bucket);
  const entry = known && known.endsAt > now ? known : { count: 0, endsAt: now + windowMs };
  entry.count += 1;
  if (!known && here.size >= HERE_MAX) here.clear();
  here.set(bucket, entry);
  return { count: entry.count, retryAfterSec: Math.max(1, Math.ceil((entry.endsAt - now) / 1000)) };
}

function refusal(rule: RateLimit, limit: number, retryAfterSec: number): Response {
  return Response.json({ error: rule.message ?? 'Too many requests. Please try again later.', retryAfter: retryAfterSec }, {
    status: 429,
    headers: {
      'Cache-Control': 'no-store', 'Retry-After': String(retryAfterSec),
      'X-RateLimit-Limit': String(limit), 'X-RateLimit-Remaining': '0',
    },
  });
}

/** Counts this request; the answer to send back when it is one too many, else null. */
export async function checkRateLimit(
  request: { headers: Headers }, rule: RateLimit, subject: RateLimitSubject = {}, deps: RateLimitDeps = {},
): Promise<Response | null> {
  const address = subject.user ? null : clientAddress(request, deps.env);
  const bucket = bucketName(rule.name, subject, address);
  const limit = subject.user || isOneVisitors(address, deps.env) ? rule.limit : rule.shared ?? rule.limit;
  let counted: Counted;
  try {
    counted = await withPatience(countRequest((deps.db ?? getDb)(), bucket, rule.windowMs));
  } catch (error) {
    log.warn('rate_limit.database_down', { name: rule.name, reason: error instanceof Error ? error.message : String(error) });
    counted = countHere(bucket, rule.windowMs, (deps.now ?? Date.now)());
  }
  return counted.count <= limit ? null : refusal(rule, limit, counted.retryAfterSec);
}

/** An allowance over a calendar span (this minute, this day), named and dated by its caller. */
export interface Allowance<R extends string> {
  /** What the caller is told when this one is used up. */
  reason: R;
  bucket: string;
  limit: number;
  endsAt: Date;
}

class UsedUp extends Error {
  constructor(readonly index: number) { super('used up'); }
}

/**
 * Takes one from every allowance, or from none: when one is used up, the others are not charged.
 * Name them in the same order everywhere, the shared ones first: that is the order of the locks.
 */
export async function takeFromAll<R extends string>(
  allowances: readonly Allowance<R>[], db: Db = getDb(),
): Promise<{ taken: true; left: Record<R, number> } | { taken: false; reason: R }> {
  const left = {} as Record<R, number>;
  try {
    await db.transaction(async (tx) => {
      for (const [index, a] of allowances.entries()) {
        const [row] = rowsOf<{ count: number }>(await tx.execute(sql`
          insert into app.rate_limits as r (bucket, window_start, count, expires_at)
          values (${a.bucket}, now(), 1, ${a.endsAt.toISOString()}::timestamptz)
          on conflict (bucket) do update set count = r.count + 1 where r.count < ${a.limit}
          returning count`));
        if (!row || a.limit < 1) throw new UsedUp(index);
        left[a.reason] = a.limit - Number(row.count);
      }
    });
    return { taken: true, left };
  } catch (error) {
    if (error instanceof UsedUp) return { taken: false, reason: allowances[error.index].reason };
    throw error;
  }
}
