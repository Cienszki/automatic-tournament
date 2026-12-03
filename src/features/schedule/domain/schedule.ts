// The schedule page's content, shaped by the tournament's format, from rows. Pure: nothing here
// knows what time it is, because the page is stored until its data changes; which round or day is
// open is chosen in the browser (./select.ts). Dates become words here, on the server.
//
//   league       season rounds, each of matchdays; a matchday shows its divisions side by side
//   swiss        rounds: a round is paired only when the last one ends, so it is the unit
//   mmr-limited  the calendar: every dated match in order, in columns of five

import { formatDate, formatDateRange, type DateContext } from '@/platform/format';

export type ScheduleFormat = 'league' | 'mmr-limited' | 'swiss';

/** A match as the query reads it. Times are ISO strings. */
export interface ScheduleMatch {
  id: string;
  stageKind: 'round_robin' | 'swiss' | 'bracket';
  groupId: string | null;
  round: number;
  matchday: number | null;
  teamAId: string | null;
  teamBId: string | null;
  bestOf: number;
  status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void';
  scheduleState: 'unscheduled' | 'proposed' | 'confirmed';
  scheduledAt: string | null;
  completedAt: string | null;
  scoreA: number | null;
  scoreB: number | null;
  code: string | null;
}

export interface ScheduleTeam { id: string; name: string; logoUrl: string | null }
export interface ScheduleGroup { id: string; name: string; tier: number | null; color: string | null; position: number }
export interface ScheduleRows { matches: readonly ScheduleMatch[]; teams: readonly ScheduleTeam[]; groups: readonly ScheduleGroup[] }

/** One match on the page. */
export interface Card {
  id: string;
  /** Team ids, looked up in `Schedule.teams`; null: not decided yet. */
  a: string | null;
  b: string | null;
  status: 'scheduled' | 'live' | 'completed';
  scoreA: number;
  scoreB: number;
  bestOf: number;
  /** Epoch milliseconds of the match, or null without a date. */
  at: number | null;
  /** The date and time in the tournament's language and zone; null without a date. */
  date: string | null;
  time: string | null;
  /** Set on a playoff match: the bracket code people use, or an empty string. */
  playoff?: string;
}

export interface DivisionColumn { id: string; name: string | null; tier: number | null; color: string | null; cards: Card[] }
export interface Matchday { number: number; columns: DivisionColumn[] }
/** `number` null: the playoffs, after every round. */
export interface LeagueRound { number: number | null; matchdays: Matchday[] }
export interface SwissRound { number: number | null; cards: Card[]; byeTeams: string[] }
export interface CalendarColumn { label: string; cards: Card[] }

export type ScheduleLayout =
  | { format: 'league'; rounds: LeagueRound[] }
  | { format: 'swiss'; rounds: SwissRound[] }
  | { format: 'mmr-limited'; columns: CalendarColumn[] };

export interface Schedule {
  teams: Record<string, { name: string; logoUrl: string | null }>;
  layout: ScheduleLayout;
  /** How many matches the page shows; 0: the empty state. */
  matches: number;
}

/** Matches stacked in one column of the calendar. */
export const MATCHES_PER_COLUMN = 5;

/** A bracket code people use (`U1A`, `GF`); a code like `lb-r1-m3` is a name for programs and is not shown. */
const DISPLAY_CODE = /^[A-Z0-9]{1,6}$/;

const isPlayoff = (m: ScheduleMatch) => m.stageKind === 'bracket';
const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Undated matches after dated ones; the same time keeps the order of the ids. */
const byDate = (a: ScheduleMatch, b: ScheduleMatch) =>
  text(a.scheduledAt ?? '9', b.scheduledAt ?? '9') || text(a.id, b.id);
const liveFirst = (a: ScheduleMatch, b: ScheduleMatch) => Number(b.status === 'live') - Number(a.status === 'live');

/** A Swiss round: live first, then dated, then undated, then finished ones in the order they ended. */
function bySwissOrder(a: ScheduleMatch, b: ScheduleMatch): number {
  const rank = (m: ScheduleMatch) => (m.status === 'live' ? 0 : m.status === 'completed' ? 3 : m.scheduledAt ? 1 : 2);
  const ended = (m: ScheduleMatch) => m.completedAt ?? m.scheduledAt ?? '';
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  return (a.status === 'completed' ? text(ended(a), ended(b)) : 0) || byDate(a, b);
}

/**
 * A Swiss tournament shows every match, dated or not; the other formats only matches with a date
 * that is more than a placeholder. A cancelled match is never shown.
 */
function visible(format: ScheduleFormat, matches: readonly ScheduleMatch[]): ScheduleMatch[] {
  const real = matches.filter((m) => m.status !== 'void');
  if (format === 'swiss') return real;
  return real.filter((m) => m.status !== 'bye' && m.scheduledAt && m.scheduleState !== 'unscheduled');
}

function toCard(m: ScheduleMatch, dates: DateContext): Card {
  // The match's date; when its result was entered only stands in for a match that has none.
  const at = m.scheduledAt ?? m.completedAt;
  return {
    id: m.id, a: m.teamAId, b: m.teamBId,
    status: m.status === 'completed' || m.status === 'live' ? m.status : 'scheduled',
    scoreA: m.scoreA ?? 0, scoreB: m.scoreB ?? 0, bestOf: m.bestOf,
    at: at ? Date.parse(at) : null,
    date: at ? formatDate(at, 'weekday', dates) : null,
    time: at ? formatDate(at, 'time', dates) : null,
    ...(isPlayoff(m) ? { playoff: m.code && DISPLAY_CODE.test(m.code) ? m.code : '' } : {}),
  };
}

function groupBy<K, T>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const out = new Map<K, T[]>();
  for (const item of items) out.set(key(item), [...(out.get(key(item)) ?? []), item]);
  return out;
}

const ascending = <T>(map: Map<number, T>): [number, T][] => [...map].sort(([a], [b]) => a - b);

function leagueRounds(matches: ScheduleMatch[], groups: readonly ScheduleGroup[], dates: DateContext): LeagueRound[] {
  const divisions = [...groups].sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0) || a.position - b.position);
  const cards = (list: ScheduleMatch[]) => [...list].sort((a, b) => liveFirst(a, b) || byDate(a, b)).map((m) => toCard(m, dates));
  const columnsOf = (list: ScheduleMatch[]): DivisionColumn[] => {
    if (!divisions.length) return [{ id: 'all', name: null, tier: null, color: null, cards: cards(list) }];
    const by = groupBy(list, (m) => m.groupId);
    const known = new Set<string | null>(divisions.map((d) => d.id));
    // A match of no division (or of one that is gone) stands in a column without a name.
    const others = list.filter((m) => !known.has(m.groupId));
    return [
      ...divisions.map(({ id, name, tier, color }) => ({ id, name, tier, color, cards: cards(by.get(id) ?? []) })),
      ...(others.length ? [{ id: 'other', name: null, tier: null, color: null, cards: cards(others) }] : []),
    ];
  };
  const rounds = ascending(groupBy(matches.filter((m) => !isPlayoff(m)), (m) => m.round)).map(([number, list]): LeagueRound => ({
    number,
    matchdays: ascending(groupBy(list, (m) => m.matchday ?? 1)).map(([day, ms]) => ({ number: day, columns: columnsOf(ms) })),
  }));
  const playoffs = matches.filter(isPlayoff);
  if (!playoffs.length) return rounds;
  return [...rounds, {
    number: null,
    matchdays: ascending(groupBy(playoffs, (m) => m.round)).map(([day, ms]) => ({
      number: day, columns: [{ id: 'playoffs', name: null, tier: null, color: null, cards: cards(ms) }],
    })),
  }];
}

function swissRounds(matches: ScheduleMatch[], teams: Schedule['teams'], dates: DateContext): SwissRound[] {
  const rounds = ascending(groupBy(matches.filter((m) => !isPlayoff(m)), (m) => m.round)).map(([number, list]): SwissRound => ({
    number,
    cards: list.filter((m) => m.status !== 'bye').sort(bySwissOrder).map((m) => toCard(m, dates)),
    byeTeams: list.filter((m) => m.status === 'bye').flatMap((m) => teams[m.teamAId ?? m.teamBId ?? '']?.name ?? []),
  }));
  const playoffs = matches.filter((m) => isPlayoff(m) && m.status !== 'bye').sort((a, b) => a.round - b.round || byDate(a, b));
  return playoffs.length ? [...rounds, { number: null, cards: playoffs.map((m) => toCard(m, dates)), byeTeams: [] }] : rounds;
}

function calendarColumns(matches: ScheduleMatch[], dates: DateContext): CalendarColumn[] {
  const sorted = [...matches].sort(byDate);
  const columns: CalendarColumn[] = [];
  for (let i = 0; i < sorted.length; i += MATCHES_PER_COLUMN) {
    const chunk = sorted.slice(i, i + MATCHES_PER_COLUMN);
    columns.push({
      label: formatDateRange(chunk[0].scheduledAt!, chunk[chunk.length - 1].scheduledAt!, 'day', dates),
      cards: chunk.map((m) => toCard(m, dates)),
    });
  }
  return columns;
}

export function buildSchedule(rows: ScheduleRows, { format, ...dates }: DateContext & { format: ScheduleFormat }): Schedule {
  const shown = visible(format, rows.matches);
  const playing = new Set(shown.flatMap((m) => [m.teamAId, m.teamBId]));
  const teams = Object.fromEntries(rows.teams.filter((t) => playing.has(t.id)).map((t) => [t.id, { name: t.name, logoUrl: t.logoUrl }]));
  const layout: ScheduleLayout = format === 'league' ? { format, rounds: leagueRounds(shown, rows.groups, dates) }
    : format === 'swiss' ? { format, rounds: swissRounds(shown, teams, dates) }
    : { format, columns: calendarColumns(shown, dates) };
  return { teams, layout, matches: shown.length };
}
