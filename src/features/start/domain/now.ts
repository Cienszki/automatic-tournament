// What stands under the stages on Start: one short table (the visitor's own group, else the first), the
// round of the playoffs being played with the way to the final, or the placings behind the champion. The
// tables, their order and the final places are other features' (tables, content); nothing is counted here
// but which rows are shown. Pure; plain JSON.

import { roundName } from '@/features/formats';
import type { SeasonMatch } from '@/features/schedule';
import { playoffsStarted, qualifierRecords, type GroupView, type TablesView } from '@/features/tables';
import { matchLine, type LineWords, type MatchLine } from './lines';
import type { StageState } from './stages';

export interface TableLine { team: string; place: number; /** "2–1", with the draws between when there are any. */ record: string; /** Null where the format gives none. */ points: number | null }
/** `name`: its group's; null when it is the only one. */
export interface ShortTable { id: string; slug: string | null; name: string | null; lines: TableLine[] }
export interface Placing { team: string; place: [from: number, to: number] }

export type StageNow =
  | { kind: 'table'; tables: ShortTable[] }
  | { kind: 'playoffs'; round: string; rounds: { name: string; state: StageState }[]; pairs: MatchLine[] }
  | { kind: 'placings'; places: Placing[] };

export const recordText = (wins: number, draws: number, losses: number) => (draws ? `${wins}–${draws}–${losses}` : `${wins}–${losses}`);

const groupTable = (g: GroupView, several: boolean, points: boolean): ShortTable => ({
  id: g.id, slug: g.slug, name: several ? g.name : null,
  lines: g.rows.map(({ teamId, place, record }) => ({ team: teamId, place, record: recordText(record.wins, record.draws, record.losses), points: points ? record.points : null })),
});

/** The tables of the stage before the playoffs; null before the draw. */
export function tablesNow(view: TablesView): Extract<StageNow, { kind: 'table' }> | null {
  // A Swiss has no points: its teams stand by their record.
  const field = qualifierRecords(view);
  const tables = field.length
    ? [{ id: 'swiss', slug: null, name: null, lines: field.map((r) => ({ team: r.teamId, place: r.place, record: recordText(r.wins, 0, r.losses), points: null })) }]
    : view.groups.filter((g) => g.rows.length > 0).map((g, _, all) => groupTable(g, all.length > 1, !view.shape.swiss));
  return tables.length ? { kind: 'table', tables } : null;
}

/** The most pairs of a round Start has room for. */
const PAIRS = 4;

function playoffsOf(view: TablesView, words: LineWords): StageNow | null {
  const { schedule } = view;
  const bracket = view.bracket.filter((m) => m.status !== 'bye' && m.bracket);
  const name = (m: SeasonMatch) => roundName(words.r, m.bracket!);
  const time = (m: SeasonMatch) => m.at ?? Infinity;
  const open = bracket.filter((m) => m.status !== 'done').sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || time(a) - time(b) || a.round - b.round)[0];
  if (!open) return null;
  const starts = new Map<string, number>();
  for (const m of bracket) starts.set(name(m), Math.min(starts.get(name(m)) ?? Infinity, time(m)));
  // The match for third place is played beside the final: it is no step on the way there.
  const way = [...starts].filter(([n]) => bracket.some((m) => name(m) === n && m.bracket!.kind !== 'third')).sort((a, b) => (a[1] === b[1] ? 0 : a[1] - b[1])).map(([n]) => n);
  const round = name(open);
  const at = way.includes(round) ? way.indexOf(round) : way.length - 1;
  return {
    kind: 'playoffs', round, rounds: way.map((n, i) => ({ name: n, state: i < at ? 'done' : i === at ? 'now' : 'next' })),
    pairs: bracket.filter((m) => name(m) === round).slice(0, PAIRS).map((m) => matchLine(schedule, m, words)),
  };
}

/** The teams behind the champion whose place is known, to the fourth. */
function placingsOf(places: Readonly<Record<string, [number, number]>>): StageNow | null {
  const list = Object.entries(places).filter(([, [from]]) => from > 1 && from <= 4).sort(([, a], [, b]) => a[0] - b[0]).map(([team, place]) => ({ team, place }));
  return list.length ? { kind: 'placings', places: list.slice(0, 3) } : null;
}

export interface NowInput { view: TablesView; places: Readonly<Record<string, [number, number]>>; drawn: boolean; over: boolean }

export function stageNow({ view, places, drawn, over }: NowInput, words: LineWords): StageNow | null {
  if (!drawn) return null;
  if (over) return placingsOf(places);
  return (playoffsStarted(view.schedule.season.matches) && playoffsOf(view, words)) || tablesNow(view);
}

const ROWS = 6;

/** The rows Start shows: the visitor's own table, six rows around their team; else the first six of the first. */
export function shortTable(tables: readonly ShortTable[], team: string | null): Omit<ShortTable, 'id'> {
  const mine = team ? tables.find((t) => t.lines.some((l) => l.team === team)) : undefined;
  const { slug, name, lines } = mine ?? tables[0];
  const at = mine ? lines.findIndex((l) => l.team === team) : 0;
  const from = Math.max(0, Math.min(at - 3, lines.length - ROWS));
  return { slug, name, lines: lines.slice(from, from + ROWS) };
}
