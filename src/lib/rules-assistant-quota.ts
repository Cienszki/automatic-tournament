// src/lib/rules-assistant-quota.ts
// What the rules assistant may spend. Every question costs money at Gemini, so the counts are in the
// database, shared by all server instances, and a question that cannot be counted is not asked.
// A person's allowance counts all tournaments together: they share the one Gemini key and its day, so
// an allowance in each tournament would let one account use up everybody's.

import 'server-only';
import type { Db } from '@/platform/db';
import { takeFromAll, userKey, type Allowance } from '@/platform/http';

function envInt(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

// Global caps keep us inside the Gemini free tier — check the real limits for the
// configured model in AI Studio (aistudio.google.com/rate-limit) and adjust via env.
export const QUOTA = {
  globalPerMinute: envInt('RULES_AI_GLOBAL_PER_MINUTE', 10),
  globalPerDay: envInt('RULES_AI_GLOBAL_PER_DAY', 500),
  userPerHour: envInt('RULES_AI_USER_PER_HOUR', 10),
  userPerDay: envInt('RULES_AI_USER_PER_DAY', 30),
};

export type QuotaDenial = 'user_hour' | 'user_day' | 'global_minute' | 'global_day';

export type QuotaResult =
  | { allowed: true; remainingToday: number }
  | { allowed: false; reason: QuotaDenial; retryAfterSec: number };

/** Gemini's daily quota resets at midnight Pacific time, so day buckets follow that clock. */
function pacificDay(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
}

function secondsUntilNextPacificDay(now: Date): number {
  const today = pacificDay(now);
  // Step forward in 10-minute increments until the Pacific date changes (≤ 145 iterations)
  let probe = now.getTime();
  while (pacificDay(new Date(probe)) === today) probe += 10 * 60 * 1000;
  return Math.max(60, Math.ceil((probe - now.getTime()) / 1000));
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * Count one question against the global quota and the caller's own, or deny it.
 * Counting happens before the Gemini call, so failed calls still use quota
 * (deliberate: a failing upstream must not become an unmetered retry loop).
 * Throws when the database does not answer: then nothing may be spent.
 */
export async function consumeRulesAssistantQuota(uid: string, { db, now = new Date() }: { db?: Db; now?: Date } = {}): Promise<QuotaResult> {
  const time = now.getTime();
  const minute = Math.floor(time / MINUTE);
  const hour = Math.floor(time / HOUR);
  const day = pacificDay(now);
  const dayEnds = new Date(time + secondsUntilNextPacificDay(now) * 1000);
  const mine = `rules-assistant:${userKey(uid)}`;

  const allowances: Allowance<QuotaDenial>[] = [
    { reason: 'global_minute', bucket: `rules-assistant:m${minute}`, limit: QUOTA.globalPerMinute, endsAt: new Date((minute + 1) * MINUTE) },
    { reason: 'global_day', bucket: `rules-assistant:d${day}`, limit: QUOTA.globalPerDay, endsAt: dayEnds },
    { reason: 'user_hour', bucket: `${mine}:h${hour}`, limit: QUOTA.userPerHour, endsAt: new Date((hour + 1) * HOUR) },
    { reason: 'user_day', bucket: `${mine}:d${day}`, limit: QUOTA.userPerDay, endsAt: dayEnds },
  ];
  const taken = await takeFromAll(allowances, db);
  if (taken.taken) return { allowed: true, remainingToday: taken.left.user_day };
  const { endsAt } = allowances.find((a) => a.reason === taken.reason)!;
  return { allowed: false, reason: taken.reason, retryAfterSec: Math.max(1, Math.ceil((endsAt.getTime() - time) / 1000)) };
}
