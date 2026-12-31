// The matches on Start in the few words its rows and the moment need, made on the server: the browser
// only chooses among them by its clock and its visitor. Pure; plain JSON.

import {
  dayWords, isWalkover, kindWords, matchContext, matchesAhead, sideWords, timeWords, untilWords, weekday, type ScheduleView, type SeasonMatch, type Words,
} from '@/features/schedule';
import { dayKey, formatDay } from '@/platform/format';

export interface MatchLine {
  /** Its address: `/<tournament>/matches/<id>`. */
  id: string;
  /** The teams' ids; null: not known yet. */
  teams: [string | null, string | null];
  /** Their names, or where each comes from ("Zwycięzca półfinału"). */
  names: [string, string];
  /** How wide each name is in capitals of the heading font on its best two lines, in ems. */
  fits: [number, number];
  status: 'upcoming' | 'live' | 'done';
  bestOf: number;
  at: number | null;
  /** The day it is played on, in the tournament's zone: "2026-12-31". */
  day: string | null;
  /** "20:00", and "czw 31 gru"; for a match without a time what is known instead ("do 4 sty"). */
  time: string | null;
  date: string;
  score: [number, number] | null;
  won: 0 | 1 | null;
  /** A walkover, a rematch, a showmatch. */
  notes: string[];
}

/** A match the moment may speak of: with where it stands, its day written out, and where to watch it. */
export interface MomentLine extends MatchLine {
  /** "Runda 2", "Półfinał". */
  context: string;
  /** "czwartek, 31 grudnia". */
  longDate: string | null;
  stream: string | null;
}

export interface LineWords extends Words { walkover: string; /** How wide a name is, on two lines, in ems. */ fit: (name: string) => number }

const inOrder = (a: SeasonMatch, b: SeasonMatch) => (a.at ?? Infinity) - (b.at ?? Infinity) || (a.id < b.id ? -1 : 1);

/** When a match was played: a result put in or corrected later is not a new one. */
export const playedAt = (m: SeasonMatch): number => m.at ?? m.end;

export function matchLine({ season }: ScheduleView, m: SeasonMatch, words: LineWords): MatchLine {
  const kind = kindWords(words.t, m);
  const names: [string, string] = [sideWords(words, season, m, 'a').text, sideWords(words, season, m, 'b').text];
  return {
    id: m.slug, teams: [m.a, m.b], names, fits: [words.fit(names[0]), words.fit(names[1])],
    status: m.status === 'bye' ? 'done' : m.status, bestOf: m.bestOf, at: m.at, day: m.at === null ? null : dayKey(m.at, season.timeZone),
    time: m.at === null ? null : timeWords(m.at, season), date: m.at !== null ? dayWords(m.at, season) : m.status === 'done' ? '' : untilWords(words.t, m, season),
    score: m.scoreA === null || m.scoreB === null ? null : [m.scoreA, m.scoreB], won: m.winnerId === null || m.status !== 'done' ? null : m.winnerId === m.a ? 0 : 1,
    notes: [...(kind ? [kind] : []), ...(isWalkover(m) ? [words.walkover] : [])],
  };
}

export function momentLine(view: ScheduleView, m: SeasonMatch, words: LineWords): MomentLine {
  const { season } = view;
  return {
    ...matchLine(view, m, words), context: matchContext(words, season, m, view.steps),
    longDate: m.at === null ? null : `${weekday(m.at, season, 'long')}, ${formatDay(m.at, 'long', season)}`,
    stream: m.casters.find((c) => c.isMain)?.streamUrl ?? view.streamUrl,
  };
}

/**
 * The matches the moment may call the next one: the first few of the season by time, then each team's own
 * (a member's), and last one that still waits for a time.
 */
export function nextLines(view: ScheduleView, words: LineWords): MomentLine[] {
  const both = (m: SeasonMatch) => m.a !== null && m.b !== null;
  const ahead = matchesAhead(view.season);
  const undated = view.season.matches.filter((m) => m.status === 'upcoming' && m.at === null && both(m)).sort((a, b) => a.round - b.round || inOrder(a, b)).slice(0, 1);
  return [...new Set([...ahead.slice(0, 4), ...[...view.nextOf.values()].sort(inOrder), ...undated])].map((m) => momentLine(view, m, words));
}

/** What is played now, by the time it began. */
export const liveLines = (view: ScheduleView, words: LineWords): MomentLine[] =>
  view.season.matches.filter((m) => m.status === 'live').sort(inOrder).map((m) => momentLine(view, m, words));

/** The matches Start's list chooses from: the latest results, and every match of the days that still have one to play. */
export interface Results { latest: MatchLine[]; days: MatchLine[] }

/** How many days ahead the page knows by itself: it is made again with every result, and one comes nearly every day. */
const DAYS = 7;
const LATEST = 6;

export function results(view: ScheduleView, words: LineWords): Results {
  const { season } = view;
  const shown = season.matches.filter((m) => m.status !== 'bye');
  const done = shown.filter((m) => m.status === 'done').sort((a, b) => playedAt(b) - playedAt(a) || b.end - a.end || (a.id < b.id ? -1 : 1));
  const key = (m: SeasonMatch) => dayKey(m.at!, season.timeZone);
  const live = shown.filter((m) => m.status === 'live' && m.at !== null);
  const days = new Set([...new Set([...live, ...matchesAhead(season)].map(key))].slice(0, DAYS));
  return {
    latest: done.slice(0, LATEST).map((m) => matchLine(view, m, words)),
    days: shown.filter((m) => m.at !== null && days.has(key(m))).sort(inOrder).map((m) => matchLine(view, m, words)),
  };
}

const RANK = { live: 0, upcoming: 1, done: 2 } as const;
const SHOWN = 5;

/**
 * What the list shows: on a match day (a match is on, or still to come) that day's matches, live first, then
 * to come, then played; on other days the latest results. `today` null: nobody's clock is known yet, so only
 * a live match tells the day. `besides`: the matches the page shows already.
 */
export function resultsNow({ latest, days }: Results, today: string | null, besides: ReadonlySet<string>): { matchday: boolean; lines: MatchLine[] } {
  const day = today ?? days.find((m) => m.status === 'live')?.day;
  const its = days.filter((m) => m.day === day);
  const matchday = its.some((m) => m.status !== 'done');
  // Played matches come newest first; the days are in the order of time.
  const list = matchday ? its.map((m, i) => [m, m.status === 'done' ? -i : i] as const).sort(([a, i], [b, j]) => RANK[a.status] - RANK[b.status] || i - j).map(([m]) => m) : latest;
  return { matchday, lines: list.filter((m) => !besides.has(m.id)).slice(0, SHOWN) };
}
