// The schedule cut into the steps a visitor walks through (NAVIGATION.md section 9), each with its
// own address: the matchdays of a league, the rounds of a Swiss and the bracket's rounds after them;
// the pages of days of a tournament whose captains set the times (day-pages.ts). A match to come
// without a time is listed nowhere, but its step stays. Pure, and it knows no clock: which step
// Terminarz opens on follows from the results alone, because the page is stored until they change.

import { dayKey } from '@/platform/format';
import { dayPages, type DayOf } from './day-pages';
import type { Season, SeasonMatch } from './season';

export type StepName =
  | { kind: 'matchday' | 'round' | 'playoffRound'; n: number }
  | { kind: 'lan' }
  | { kind: 'days'; from: number; to: number };

/** The heading a step stands under in the row of tabs: a new one starts after a gap. */
export type StepGroup = { kind: 'matchdays' | 'rounds' | 'playoffs' | 'days' } | { kind: 'leg'; n: number };

export interface Step {
  /** The last part of its address: `round-2`, `matchday-3`, `playoffs-1`, `lan`, `2026-06-22`. */
  key: string;
  name: StepName;
  group: StepGroup;
  /** The matches it lists. */
  matches: SeasonMatch[];
  /** The ids of all its matches, listed or not. */
  ids: string[];
  /** Its days, for a page of days. */
  days: DayOf<SeasonMatch>[] | null;
  /** How many of its matches wait for a time: not listed, but the step is not over. */
  undated: number;
  /** Teams that sit a Swiss round out. */
  byes: string[];
  /** A Swiss round that is not paired yet: it is once this round ends. */
  pendingAfter: number | null;
}

/** A match to come without a time is shown nowhere: not on Terminarz, not on a team's page. */
export const isDated = (m: SeasonMatch): boolean => m.at !== null || m.status !== 'upcoming';

const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Live first, then by time (a finished match without one by when its result came). */
const inRound = (a: SeasonMatch, b: SeasonMatch) =>
  Number(b.status === 'live') - Number(a.status === 'live') || (a.at ?? a.end) - (b.at ?? b.end) || text(a.id, b.id);
const inDay = (a: SeasonMatch, b: SeasonMatch) => a.at! - b.at! || text(a.id, b.id);

function groupBy<K>(list: readonly SeasonMatch[], keyOf: (m: SeasonMatch) => K): Map<K, SeasonMatch[]> {
  const out = new Map<K, SeasonMatch[]>();
  for (const m of list) out.set(keyOf(m), [...(out.get(keyOf(m)) ?? []), m]);
  return out;
}

function step(key: string, name: StepName, group: StepGroup, all: readonly SeasonMatch[]): Step {
  const real = all.filter((m) => m.status !== 'bye');
  const shown = real.filter(isDated).sort(inRound);
  const byes = name.kind === 'round' ? all.filter((m) => m.status === 'bye').flatMap((m) => m.a ?? m.b ?? []) : [];
  return { key, name, group, matches: shown, ids: all.map((m) => m.id), days: null, undated: real.length - shown.length, byes, pendingAfter: null };
}

const ascending = (map: Map<number, SeasonMatch[]>) => [...map].sort(([a], [b]) => a - b);

function playoffSteps(matches: SeasonMatch[], lan: boolean): Step[] {
  const real = matches.filter((m) => m.status !== 'bye');
  if (!real.length) return [];
  if (lan) return [step('lan', { kind: 'lan' }, { kind: 'playoffs' }, real)];
  return ascending(groupBy(real, (m) => m.round)).map(([n, list]) => step(`playoffs-${n}`, { kind: 'playoffRound', n }, { kind: 'playoffs' }, list));
}

function leagueSteps(matches: SeasonMatch[]): Step[] {
  const legs = ascending(groupBy(matches, (m) => m.round));
  return legs.flatMap(([leg, list]) => ascending(groupBy(list, (m) => m.matchday ?? 1)).map(([n, day]) => (legs.length > 1
    ? step(`round-${leg}-matchday-${n}`, { kind: 'matchday', n }, { kind: 'leg', n: leg }, day)
    : step(`matchday-${n}`, { kind: 'matchday', n }, { kind: 'matchdays' }, day))));
}

function swissSteps(matches: SeasonMatch[], planned: number): Step[] {
  const rounds = groupBy(matches, (m) => m.round);
  return Array.from({ length: Math.max(planned, 0, ...rounds.keys()) }, (_, i) => {
    const n = i + 1;
    const made = step(`round-${n}`, { kind: 'round', n }, { kind: 'rounds' }, rounds.get(n) ?? []);
    return rounds.has(n) ? made : { ...made, pendingAfter: n - 1 };
  });
}

function daySteps(matches: readonly SeasonMatch[], timeZone: string): Step[] {
  const dated = matches.filter((m) => m.at !== null && m.status !== 'bye').sort(inDay);
  const days = [...groupBy(dated, (m) => dayKey(m.at!, timeZone))].map(([key, list]) => ({ key, at: list[0].at!, matches: list }));
  return dayPages(days).map((page) => ({
    key: page[0].key, name: { kind: 'days', from: page[0].at, to: page[page.length - 1].at }, group: { kind: 'days' },
    matches: page.flatMap((d) => d.matches), ids: page.flatMap((d) => d.matches.map((m) => m.id)), days: page, undated: 0, byes: [], pendingAfter: null,
  }));
}

/** The steps in order; none before the draw. */
export function buildSteps(season: Season): Step[] {
  if (!season.matches.length) return [];
  if (season.format === 'mmr-limited') return daySteps(season.matches, season.timeZone);
  const isBracket = (m: SeasonMatch) => m.stageKind === 'bracket';
  const main = season.matches.filter((m) => !isBracket(m));
  const planned = Math.max(0, ...season.stages.filter((s) => s.kind === 'swiss').map((s) => s.plannedRounds ?? 0));
  const swiss = season.stages.some((s) => s.kind === 'swiss');
  return [...(season.format === 'league' ? leagueSteps(main) : swissSteps(main, planned)), ...playoffSteps(season.matches.filter(isBracket), swiss)];
}

/**
 * The step an address names, or null. A day of the season opens the page it stands in, or the next one
 * after it; a day before the first or after the last is nobody's (each answer is stored, and dates have no
 * end). `playoffs` opens their first round.
 */
export function stepAt(steps: readonly Step[], key: string): Step | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    if (Number.isNaN(Date.parse(key)) || !steps[0]?.days || key < steps[0].key) return null;
    return steps.find((s) => s.days!.at(-1)!.key >= key) ?? null;
  }
  if (key === 'playoffs') return steps.find((s) => s.group.kind === 'playoffs') ?? null;
  return steps.find((s) => s.key === key) ?? null;
}

/**
 * The matches to come, by time, that a later result has not overtaken: one nobody played or moved is
 * not the next one. A result counts from when it was there: a walkover given weeks before the
 * match's day overtakes nothing.
 */
export function matchesAhead(season: Season): SeasonMatch[] {
  const played = season.matches.filter((m) => m.at !== null && (m.status === 'done' || m.status === 'live')).map((m) => Math.min(m.at!, m.end));
  const frontier = played.length ? dayKey(Math.max(...played), season.timeZone) : '';
  return season.matches.filter((m) => m.status === 'upcoming' && m.at !== null && dayKey(m.at, season.timeZone) >= frontier).sort(inDay);
}

/** The next match to be played, and those that start with it. */
export function nextMatches(season: Season): SeasonMatch[] {
  const list = matchesAhead(season);
  return list.filter((m) => m.at === list[0].at);
}

/**
 * The step Terminarz opens on: the one with a live match, else with the next match, else the first
 * one still waiting for times after the last results, else the last one with matches.
 */
export function openingStep(season: Season, steps: readonly Step[]): Step | null {
  const live = steps.find((s) => s.matches.some((m) => m.status === 'live'));
  if (live) return live;
  const next = nextMatches(season)[0];
  const withNext = next && steps.find((s) => s.matches.some((m) => m.id === next.id));
  if (withNext) return withNext;
  const last = (has: (m: SeasonMatch) => boolean) => Math.max(0, steps.reduce((at, s, i) => (s.matches.some(has) ? i : at), -1));
  // Played, not given up: a walkover may be given rounds ahead.
  return steps.slice(last((m) => m.status === 'done' && !m.forfeitTeamId)).find((s) => s.undated > 0) ?? steps[last(() => true)] ?? null;
}

/** The step a match stands in, or the one Terminarz opens on for a match that stands in none. */
export const stepOf = (season: Season, steps: readonly Step[], match: SeasonMatch): Step | null =>
  steps.find((s) => s.ids.includes(match.id)) ?? openingStep(season, steps);
