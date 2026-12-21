// The schedule cut into the steps a visitor walks through, as the live Terminarz does
// (src/features/schedule/domain/schedule.ts): matchdays of a league, rounds of a Swiss, and the
// bracket's rounds after them; an MMR-limited tournament's dated matches in columns of five, in date
// order, each named by its dates (`calendarColumns`).

import type { Place } from '../places';
import type { SeasonMatch } from './cut';
import { dayKey, words } from './time';
import { t } from '../text';

export interface Unit {
  /** Also the last part of its address: `k2`, `r3`, `2026-06-14`, `p1`, `lan`. */
  key: string;
  short: string;
  shortSub?: string;
  label: string;
  /** The heading it stands under in a strip. */
  group: string;
  matches: SeasonMatch[];
  /** Team ids sitting a Swiss round out. */
  byes: string[];
  /** A Swiss round not paired yet: paired once this round ends. */
  pending?: number;
  start: number | null;
  end: number | null;
  place: Place;
}

export type Format = 'league' | 'swiss' | 'mmr-limited';

/** Matches in one column of an MMR-limited tournament's calendar, as on the live site (MATCHES_PER_COLUMN). */
export const MATCHES_PER_COLUMN = 5;

const rank = (m: SeasonMatch) => (m.status === 'live' ? 0 : m.at === null && m.status !== 'done' ? 2 : 1);
const sorted = (list: SeasonMatch[]) => [...list].sort((a, b) => rank(a) - rank(b) || (a.at ?? a.end) - (b.at ?? b.end));

function unit(key: string, over: Omit<Unit, 'key' | 'place' | 'byes' | 'start' | 'end'> & { byes?: string[] }, order: 'live first' | 'as given' = 'live first'): Unit {
  const times = over.matches.map((m) => m.at ?? m.end);
  return { byes: [], ...over, key, matches: order === 'as given' ? over.matches : sorted(over.matches), start: times.length ? Math.min(...times) : null, end: over.matches.length ? Math.max(...over.matches.map((m) => m.end)) : null, place: { kind: 'schedule', unit: key } };
}

function by<K>(list: SeasonMatch[], keyOf: (m: SeasonMatch) => K): Map<K, SeasonMatch[]> {
  const out = new Map<K, SeasonMatch[]>();
  for (const m of list) { const k = keyOf(m); const at = out.get(k); if (at) at.push(m); else out.set(k, [m]); }
  return out;
}

function playoffUnits(list: SeasonMatch[], lan: boolean): Unit[] {
  const real = list.filter((m) => m.status !== 'bye');
  if (!real.length) return [];
  if (lan) return [unit('lan', { short: 'LAN', label: t('schedule.lan'), group: t('schedule.playoffs'), matches: real })];
  return [...by(real, (m) => m.round)].sort(([x], [y]) => x - y).map(([r, matches]) => unit(`p${r}`, { short: `P${r}`, label: t('schedule.playoffRound', { n: r }), group: t('schedule.playoffs'), matches }));
}

function leagueUnits(list: SeasonMatch[]): Unit[] {
  const legs = new Set(list.map((m) => m.round)).size;
  return [...by(list, (m) => `${m.round}|${m.matchday ?? 1}`)]
    .map(([k, matches]) => { const [round, day] = k.split('|').map(Number); return { round, day, matches }; })
    .sort((a, b) => a.round - b.round || a.day - b.day)
    .map(({ round, day, matches }) => unit(legs > 1 ? `r${round}k${day}` : `k${day}`, { short: `K${day}`, label: t('schedule.matchday', { n: day }), group: legs > 1 ? t('schedule.round', { n: round }) : t('schedule.matchdays'), matches }));
}

function swissUnits(list: SeasonMatch[], rounds: number): Unit[] {
  const groups = by(list, (m) => m.round);
  return Array.from({ length: Math.max(rounds, ...groups.keys(), 0) }, (_, i) => {
    const r = i + 1;
    const all = groups.get(r) ?? [];
    const label = t('schedule.round', { n: r });
    if (!all.length) return unit(`r${r}`, { short: `R${r}`, label, group: t('schedule.rounds'), matches: [], pending: r - 1 });
    return unit(`r${r}`, { short: `R${r}`, label, group: t('schedule.rounds'), matches: all.filter((m) => m.status !== 'bye'), byes: all.filter((m) => m.status === 'bye').map((m) => (m.a ?? m.b)!) });
  });
}

const monthOf = (at: number, zone: string) => words(at, zone).dateShort.split(' ')[1];

/** "22–26 cze", "29 cze – 3 lip", "22 cze": a column's dates in short, for its tab. */
export function rangeShort(from: number, to: number, zone: string): string {
  const a = words(from, zone);
  const b = words(to, zone);
  if (dayKey(from, zone) === dayKey(to, zone)) return a.dateShort;
  return monthOf(from, zone) === monthOf(to, zone) ? `${a.day}–${b.dateShort}` : `${a.dateShort} – ${b.dateShort}`;
}

/** "22–26 czerwca", "29 czerwca – 3 lipca", "22 czerwca": the same in full, for its title. */
export function rangeLong(from: number, to: number, zone: string): string {
  const a = words(from, zone);
  const b = words(to, zone);
  if (dayKey(from, zone) === dayKey(to, zone)) return a.dateLong;
  return monthOf(from, zone) === monthOf(to, zone) ? `${a.day}–${b.dateLong}` : `${a.dateLong} – ${b.dateLong}`;
}

/**
 * Every dated match in date order, five to a column, as the live calendar does. A column's address is
 * the day of its first match (`2026-06-22`, then `2026-06-22-2` when two columns start that day).
 */
function columnUnits(list: SeasonMatch[], zone: string): Unit[] {
  const dated = list.filter((m) => m.at !== null && m.status !== 'bye').sort((x, y) => x.at! - y.at! || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  const taken = new Set<string>();
  const out: Unit[] = [];
  for (let i = 0; i < dated.length; i += MATCHES_PER_COLUMN) {
    const matches = dated.slice(i, i + MATCHES_PER_COLUMN);
    const from = matches[0].at!;
    const to = matches[matches.length - 1].at!;
    const base = dayKey(from, zone);
    let key = base;
    for (let n = 2; taken.has(key); n++) key = `${base}-${n}`;
    taken.add(key);
    const group = matches.every((m) => m.stageKind === 'bracket') ? t('schedule.playoffs') : t('schedule.groupStage');
    out.push(unit(key, { short: rangeShort(from, to, zone), label: rangeLong(from, to, zone), group, matches }, 'as given'));
  }
  return out;
}

export function buildUnits(format: Format, matches: SeasonMatch[], zone: string, swissRounds: number, lan: boolean): Unit[] {
  if (format === 'mmr-limited') return columnUnits(matches, zone);
  const bracket = playoffUnits(matches.filter((m) => m.stageKind === 'bracket'), lan);
  const main = matches.filter((m) => m.stageKind !== 'bracket');
  return [...(format === 'league' ? leagueUnits(main) : swissUnits(main, swissRounds)), ...bracket];
}

/**
 * The unit an address names. An address of a day (`/schedule/2026-06-24`, as shared before the
 * calendar had columns) opens the column holding that day's first match.
 */
export function unitByKey(units: readonly Unit[], key: string, zone: string): Unit | null {
  const exact = units.find((u) => u.key === key);
  if (exact || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return exact ?? null;
  return units.find((u) => u.matches.some((m) => m.at !== null && dayKey(m.at, zone) === key)) ?? null;
}

/** The unit to open on: the first with something live or to play today or later, else the last with matches. */
export function currentUnit(units: readonly Unit[], now: number, zone: string): number {
  const today = dayKey(now, zone);
  const i = units.findIndex((u) => u.matches.some((m) => m.status === 'live' || (m.status === 'upcoming' && (m.at === null || dayKey(m.at, zone) >= today))));
  if (i >= 0) return i;
  const last = units.map((u) => u.matches.length > 0).lastIndexOf(true);
  return Math.max(0, last);
}
