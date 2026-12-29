// The schedule cut into the steps a visitor walks through, as the live Terminarz does
// (src/features/schedule/domain/schedule.ts): matchdays of a league, rounds of a Swiss, and the
// bracket's rounds after them; an MMR-limited tournament's dated matches by weeks, Monday to Sunday,
// because its captains agree on the times and the days are irregular (NAVIGATION.md, section 9).

import type { Place } from '../places';
import type { SeasonMatch } from './cut';
import { DAY, dayKey, words } from './time';
import { t } from '../text';

export interface Unit {
  /** Also the last part of its address: `k2`, `r3`, `2026-06-15` (a week's Monday), `p1`, `lan`. */
  key: string;
  short: string;
  shortSub?: string;
  label: string;
  /** The heading it stands under in a strip. */
  group: string;
  matches: SeasonMatch[];
  /** How many matches wait for a time: they are not shown, but the step is not over. */
  undated: number;
  /** Team ids sitting a Swiss round out. */
  byes: string[];
  /** A Swiss round not paired yet: paired once this round ends. */
  pending?: number;
  start: number | null;
  end: number | null;
  place: Place;
}

export type Format = 'league' | 'swiss' | 'mmr-limited';

const rank = (m: SeasonMatch) => (m.status === 'live' ? 0 : m.at === null && m.status !== 'done' ? 2 : 1);
const sorted = (list: SeasonMatch[]) => [...list].sort((a, b) => rank(a) - rank(b) || (a.at ?? a.end) - (b.at ?? b.end));

function unit(key: string, over: Omit<Unit, 'key' | 'place' | 'byes' | 'undated' | 'start' | 'end'> & { byes?: string[] }, order: 'live first' | 'as given' = 'live first'): Unit {
  const shown = over.matches.filter(isDated);
  const times = shown.map((m) => m.at ?? m.end);
  return { byes: [], ...over, key, matches: order === 'as given' ? shown : sorted(shown), undated: over.matches.length - shown.length, start: times.length ? Math.min(...times) : null, end: shown.length ? Math.max(...shown.map((m) => m.end)) : null, place: { kind: 'schedule', unit: key } };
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

/** "22–26 cze", "29 cze – 3 lip", "22 cze": a step's dates in short, for its tab. */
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

/** Noon (UTC) of a day key, a moment safely inside that day in every European zone. */
const noonOf = (key: string) => Date.parse(`${key}T12:00:00Z`);

/** Monday of a day's week, both as day keys. */
export function mondayOf(key: string): string {
  const noon = noonOf(key);
  return new Date(noon - ((new Date(noon).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

/** The dated matches by weeks, Monday to Sunday, in date order; a week without matches is no step. Its address is its Monday. */
function weekUnits(list: SeasonMatch[], zone: string): Unit[] {
  const dated = list.filter((m) => m.at !== null && m.status !== 'bye').sort((x, y) => x.at! - y.at! || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  return [...by(dated, (m) => mondayOf(dayKey(m.at!, zone)))].map(([monday, matches]) => {
    const from = noonOf(monday);
    const to = from + 6 * DAY;
    return unit(monday, { short: rangeShort(from, to, zone), label: rangeLong(from, to, zone), group: t('schedule.weeks'), matches }, 'as given');
  });
}

/** A match to come without a time is shown nowhere: not on Terminarz, not on a team's page (owner, 2026-12-30). */
export const isDated = (m: SeasonMatch): boolean => m.at !== null || m.status !== 'upcoming';

export function buildUnits(format: Format, matches: SeasonMatch[], zone: string, swissRounds: number, lan: boolean): Unit[] {
  if (format === 'mmr-limited') return weekUnits(matches, zone);
  const bracket = playoffUnits(matches.filter((m) => m.stageKind === 'bracket'), lan);
  const main = matches.filter((m) => m.stageKind !== 'bracket');
  return [...(format === 'league' ? leagueUnits(main) : swissUnits(main, swissRounds)), ...bracket];
}

/** The unit an address names. Any day (`/schedule/2026-06-24`) opens its week; so does an old column's address (`2026-06-24-2`). */
export function unitByKey(units: readonly Unit[], key: string): Unit | null {
  const day = /^(\d{4}-\d{2}-\d{2})(-\d+)?$/.exec(key)?.[1];
  const at = day && !Number.isNaN(Date.parse(day)) ? mondayOf(day) : key;
  return units.find((u) => u.key === at) ?? null;
}

/** The unit to open on: the first with something live, to play today or later, or waiting for a time, else the last with matches. */
export function currentUnit(units: readonly Unit[], now: number, zone: string): number {
  const today = dayKey(now, zone);
  const i = units.findIndex((u) => u.undated > 0 || u.matches.some((m) => m.status === 'live' || (m.status === 'upcoming' && dayKey(m.at!, zone) >= today)));
  if (i >= 0) return i;
  const last = units.map((u) => u.matches.length > 0).lastIndexOf(true);
  return Math.max(0, last);
}
