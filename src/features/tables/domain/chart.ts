// The Swiss part of the season as one chart: a column per round; the seeded four and their final
// above, the Swiss field and its matches for places below; in each column the matches grouped by
// the record their teams came with ("1–0"). Says what stands where, how tall a row may be, and the
// roads of every team from match to match. A Swiss without a LAN is the lower half alone. Pure.

import { swissOver, type Qualifier, type QualifierMatch, type QualifierTie, type SeriesRecord } from '@/features/formats';
import { recordBefore, type Season } from '@/features/schedule';
import { TIE } from './chart-ids';

export type Band = 'top' | 'bottom';
export type ChartLabel = 'seeded' | 'final' | 'swiss' | 'places';

export interface Bucket {
  id: string;
  /** "1–0", or "1–0 / 0–1" for a match between two records. */
  record: string;
  matches: QualifierMatch[];
  /** The box of the teams level for the last places that go on. */
  tie: QualifierTie | null;
}

/** One band of one round: what it is called where a part of the qualifier starts, and its groups of matches. */
export interface ChartCell { band: Band; col: number; label: ChartLabel | null; /** The part it belongs to, for a round that stands alone. */ part: ChartLabel | null; buckets: Bucket[] }

export interface Chart {
  cols: number;
  /** Rounds that are completely played. */
  after: number;
  cells: ChartCell[];
  /** Whether the chart has its upper half (a Swiss without a LAN has none). */
  bands: Band[];
  /** Where each team's qualifier ends, by `match:team`: the LAN, or its place. */
  ends: Map<string, { lan: boolean; place: number }>;
}

/** A record: series or games won and lost ("4–1"). */
export const dash = (a: number, b: number): string => `${a}–${b}`;
/** The result of a match ("2:0"), written so on the whole site. */
export const score = (a: number, b: number): string => `${a}:${b}`;
const text = (r: SeriesRecord) => dash(r[0], r[1]);
const bandOf = (stage: QualifierMatch['stage']): Band => (stage === 'A' || stage === 'F' ? 'top' : 'bottom');
const LABELS = { A: 'seeded', F: 'final', B: 'swiss', P: 'places' } as const;

/** What the chart needs of a qualifier; a Swiss without a LAN fills the same shape. */
export type ChartInput = Pick<Qualifier, 'matches' | 'totalRounds' | 'after' | 'tiebreak' | 'placements'>;

/** A Swiss without a LAN: its paired rounds, and room for those the organizer planned. */
export function plainSwiss(season: Season): ChartInput {
  const matches = season.matches.filter((m) => m.stageKind === 'swiss' && m.a && m.kind === 'regular').map((m): QualifierMatch => {
    const over = m.status === 'done' || m.status === 'bye';
    const rec = (side: 'a' | 'b'): SeriesRecord => { const r = recordBefore(season, m, side); return [r?.won ?? 0, r?.lost ?? 0]; };
    return { id: m.id, stage: 'B', round: m.round, a: m.a!, b: m.status === 'bye' ? null : m.b, sa: over ? m.scoreA ?? 0 : 0, sb: over ? m.scoreB ?? 0 : 0, recA: rec('a'), recB: rec('b'), state: over ? 'played' : 'next' };
  });
  const last = Math.max(0, ...matches.map((m) => m.round));
  const planned = season.stages.find((s) => s.kind === 'swiss')?.plannedRounds ?? 0;
  const open = matches.filter((m) => m.state !== 'played').map((m) => m.round);
  return { matches, totalRounds: Math.max(last, planned), after: open.length ? Math.min(...open) - 1 : last, tiebreak: null, placements: [] };
}

function buckets(list: readonly QualifierMatch[]): Bucket[] {
  const out = new Map<string, Bucket & { best: SeriesRecord; mixed: boolean }>();
  for (const m of list) {
    const mixed = !!m.b && text(m.recA) !== text(m.recB);
    const record = mixed ? `${text(m.recA)} / ${text(m.recB)}` : text(m.recA);
    const id = `${m.stage}-${m.round}-${record}`;
    const b = out.get(id) ?? { id, record, matches: [], tie: null, best: m.recA, mixed };
    b.matches.push(m);
    out.set(id, b);
  }
  return [...out.values()].sort((a, b) => b.best[0] - a.best[0] || a.best[1] - b.best[1] || Number(a.mixed) - Number(b.mixed)).map(({ id, record, matches, tie }) => ({ id, record, matches, tie }));
}

export function chartOf(q: ChartInput): Chart {
  const firstOf = (stage: QualifierMatch['stage']) => Math.min(...q.matches.filter((m) => m.stage === stage).map((m) => m.round));
  const starts = new Map((['A', 'F', 'B', 'P'] as const).map((stage) => [`${bandOf(stage)}-${firstOf(stage)}`, LABELS[stage]] as const));
  const bands = (['top', 'bottom'] as const).filter((band) => q.matches.some((m) => bandOf(m.stage) === band));
  const cells = bands.flatMap((band) => { let part: ChartLabel | null = null; return Array.from({ length: q.totalRounds }, (_, i): ChartCell => {
    const col = i + 1;
    const label = bands.length > 1 ? starts.get(`${band}-${col}`) ?? null : null;
    part = label ?? part;
    const list = buckets(q.matches.filter((m) => m.round === col && bandOf(m.stage) === band));
    if (band === 'top' && q.tiebreak?.round === col) list.push({ id: TIE, record: text(q.tiebreak.record), matches: [], tie: q.tiebreak });
    return { band, col, label, part, buckets: list };
  }); });
  return { cols: q.totalRounds, after: q.after, cells, bands, ends: endsOf(q) };
}

/** Beside a team's last match, once every match of the round that settles its place is over. */
function endsOf({ matches, placements, after }: ChartInput): Chart['ends'] {
  const last = new Map<string, QualifierMatch>();
  for (const m of [...matches].sort((a, b) => a.round - b.round)) for (const id of [m.a, m.b]) if (id) last.set(id, m);
  return new Map(placements.flatMap((p) => {
    const m = last.get(p.teamId);
    return m && p.round <= after ? [[`${m.id}:${p.teamId}`, { lan: p.lan, place: p.place }] as const] : [];
  }));
}

const MOST_COMING = 6;

/**
 * Who can still come to a group of matches that is not paired yet, by bucket: the teams of its part
 * whose record can become the group's own. Only where they are few enough to say something.
 */
export function comingOf({ matches }: Pick<ChartInput, 'matches'>, { cells }: Pick<Chart, 'cells'>): Map<string, string[]> {
  const records = new Map<string, { stage: QualifierMatch['stage']; won: number; lost: number }>();
  for (const m of [...matches].sort((a, b) => a.round - b.round)) {
    if (m.state === 'future') continue;
    for (const side of [0, 1] as const) {
      const id = side ? m.b : m.a;
      if (!id) continue;
      const [won, lost] = side ? m.recB : m.recA;
      const win = !m.b || (side ? m.sb > m.sa : m.sa > m.sb);
      records.set(id, { stage: m.stage, won: won + (m.state === 'played' && win ? 1 : 0), lost: lost + (m.state === 'played' && !win ? 1 : 0) });
    }
  }
  const out = new Map<string, string[]>();
  for (const { col, buckets: list } of cells) {
    const shown = new Set(matches.filter((m) => m.round === col).flatMap((m) => [showsTeam(m, 0) ? m.a : '', showsTeam(m, 1) ? m.b : '']));
    for (const b of list) {
      const first = b.matches[0];
      const open = b.matches.some((m) => !showsTeam(m, 0) || (m.b && !showsTeam(m, 1)));
      if (!first || !open || (first.stage !== 'A' && first.stage !== 'B') || b.record.includes('/')) continue;
      const [won, lost] = first.recA;
      const teams = [...records].flatMap(([id, r]) => (r.stage === first.stage && !shown.has(id) && r.won <= won && r.lost <= lost ? [id] : []));
      if (teams.length && teams.length <= MOST_COMING) out.set(b.id, teams);
    }
  }
  return out;
}

/** The round a phone opens at: the one that is played now, else the last one played. */
export function openRound({ matches, after, totalRounds }: ChartInput): number {
  const paired = matches.some((m) => m.round === after + 1 && m.state !== 'future');
  return Math.min(totalRounds, Math.max(1, paired ? after + 1 : after));
}

// -- How tall a row may be ------------------------------------------------------------------------

/** The chart's sizes in its own units: a record's heading, the gaps, a round's and a band's name. */
export const CHART = { record: 20, cardGap: 6, bucketGap: 14, bandGap: 30, head: 26, label: 20, between: 3, width: 1440, height: 940, minRow: 24, maxRow: 52 } as const;
/** A chart of one part needs no name over it: the page says it already. */
export const labelRoom = ({ bands }: Pick<Chart, 'bands'>) => (bands.length > 1 ? CHART.label : 0);

/** A column's height is `fixed + rows × row`. */
interface Height { fixed: number; rows: number }

function heightOf(cell: ChartCell): Height {
  const parts = cell.buckets.map((b): Height => {
    const n = b.matches.length;
    return b.tie ? { rows: b.tie.teams.length, fixed: CHART.record + 2 } : { rows: n * 2, fixed: CHART.record + n * CHART.between + (n - 1) * CHART.cardGap };
  });
  return { rows: parts.reduce((s, p) => s + p.rows, 0), fixed: parts.reduce((s, p) => s + p.fixed, 0) + Math.max(0, parts.length - 1) * CHART.bucketGap };
}

/** Drops every height another one is never smaller than. */
const tallest = (list: readonly Height[]): Height[] =>
  list.filter((h, i) => !list.some((o, k) => k !== i && o.rows >= h.rows && o.fixed >= h.fixed && (o.rows > h.rows || o.fixed > h.fixed || k < i)));

/**
 * What limits a row: the chart fits when `fixed + rows × row` is no more than its page for every
 * entry. One for each pair of a tall column above and a tall one below; usually a single pair.
 */
export function rowLimits(chart: Chart): Height[] {
  const per = chart.bands.map((band) => tallest(chart.cells.filter((c) => c.band === band).map(heightOf)));
  const base = CHART.head + labelRoom(chart) * chart.bands.length + (chart.bands.length - 1) * CHART.bandGap;
  const pairs = per.reduce<Height[]>((all, list) => all.flatMap((a) => list.map((b) => ({ rows: a.rows + b.rows, fixed: a.fixed + b.fixed }))), [{ rows: 0, fixed: base }]);
  return tallest(pairs).filter((h) => h.rows > 0);
}

// -- The roads of the teams -----------------------------------------------------------------------

export type Tone = 'won' | 'lost' | 'open';
/** One team going from one match (or the tiebreak box) to its next. `shown`: whether the next match already shows it. */
export interface Move { team: string; from: string; to: string; tone: Tone; shown: boolean }

/** Whether a match shows this team: a match not paired yet shows only the certain ones. */
export const showsTeam = (m: QualifierMatch, side: 0 | 1): boolean => m.state !== 'future' || !!m.known?.[side];

/**
 * The moves with every match a team can still come to. Who meets whom inside a group of a round is
 * not known before it is paired, so a move into a hidden place leads to each match of its group
 * that still has one. So an empty box shows where its teams will come from.
 */
export function spread(chart: Chart, moves: readonly Move[]): Move[] {
  const groups = new Map(chart.cells.flatMap((c) => c.buckets).flatMap((b) => {
    const open = b.matches.filter((m) => !showsTeam(m, 0) || !showsTeam(m, 1)).map((m) => m.id);
    return open.map((id) => [id, open] as const);
  }));
  return moves.flatMap((mv) => (mv.shown ? [mv] : (groups.get(mv.to) ?? [mv.to]).map((to) => ({ ...mv, to }))));
}

export function movesOf({ matches, tiebreak }: ChartInput): Move[] {
  const reached = swissOver(matches);
  const byTeam = new Map<string, QualifierMatch[]>();
  for (const m of [...matches].sort((a, b) => a.round - b.round)) for (const id of [m.a, m.b]) if (id) byTeam.set(id, [...(byTeam.get(id) ?? []), m]);
  return [...byTeam].flatMap(([team, list]) => list.slice(0, -1).flatMap((m, i): Move[] => {
    const next = list[i + 1];
    const won = m.a === team ? m.sa > m.sb || !m.b : m.sb > m.sa;
    const tone: Tone = m.state !== 'played' ? 'open' : won ? 'won' : 'lost';
    const to = { to: next.id, shown: showsTeam(next, next.a === team ? 0 : 1) };
    if (!tiebreak?.teams.includes(team) || m.round !== tiebreak.round) return [{ team, from: m.id, tone, ...to }];
    const settled = tiebreak.decided && reached;
    return [
      { team, from: m.id, to: TIE, tone, shown: reached },
      { team, from: TIE, tone: settled ? (tiebreak.advanced.includes(team) ? 'won' : 'lost') : 'open', ...to },
    ];
  }));
}
