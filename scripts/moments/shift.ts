// Moving a cut in time, so that its moment is now: every time in every row, and every ISO time
// inside a JSON column (stage rounds, sign-up dates, penalties, the pick'em deadline), moves by
// the same amount. Text columns are never touched, so a name that looks like a date stays. Pure.

import { getTableColumns } from 'drizzle-orm';
import * as s from '../../src/platform/db/schema';
import { MINUTE, eventBetween, type Story } from './story';
import { TABLE_ORDER, TABLES, type TournamentRows } from './rows';

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** Every ISO time inside a JSON value, moved; everything else as it was. */
export function shiftJson<T>(value: T, delta: number): T {
  if (typeof value === 'string') return (ISO.test(value) ? new Date(Date.parse(value) + delta).toISOString() : value) as T;
  if (Array.isArray(value)) return value.map((v) => shiftJson(v, delta)) as T;
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shiftJson(v, delta)])) as T;
  }
  return value;
}

type Table = (typeof TABLES)[keyof typeof TABLES] | typeof s.tournaments;

function jsonKeys(table: Table): Set<string> {
  return new Set(Object.entries(getTableColumns(table)).filter(([, c]) => c.dataType === 'json').map(([k]) => k));
}

function shiftRow<R extends Record<string, unknown>>(row: R, json: Set<string>, delta: number): R {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Date ? new Date(v.getTime() + delta) : json.has(k) ? shiftJson(v, delta) : v;
  }
  return out as R;
}

export function shiftRows(rows: TournamentRows, delta: number): TournamentRows {
  const out = { tournament: shiftRow(rows.tournament, jsonKeys(s.tournaments), delta) } as TournamentRows;
  for (const key of TABLE_ORDER) {
    const json = jsonKeys(TABLES[key]);
    (out[key] as unknown[]) = (rows[key] as Record<string, unknown>[]).map((r) => shiftRow(r, json, delta));
  }
  return out;
}

/**
 * How far to move a moment `at` so that it lands on `now`: rounded to a quarter of an hour, so
 * that a match at 19:00 stays on a quarter, unless that rounding would step over something that
 * happens (a game ending, a match starting); then to the minute.
 */
export function shiftFor(story: Story, at: number, now: number): number {
  const exact = now - at;
  for (const step of [15 * MINUTE, 5 * MINUTE, MINUTE]) {
    const delta = Math.round(exact / step) * step;
    // The moment the copy really shows, in the source's time.
    const shown = now - delta;
    if (!eventBetween(story, at, shown)) return delta;
  }
  return exact;
}
