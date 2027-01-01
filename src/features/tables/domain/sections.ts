// The LAN qualifier's tables at this moment: the seeded four and the Swiss field while they play;
// then the seeded four (decided), the qualifier's final and the matches for places 7 and on; once
// every place is certain, the final order alone. Each with the line that sends teams on. The
// qualifier has no points: teams stand by series, then games, then seed. But games decide nothing:
// who goes on from teams level on series at the Swiss cut is the organizer's choice, and level teams
// at the end of the matches for places play on. So those share a place until it is settled. Pure.

import { swissOver, type CutLine, type Qualifier, type QualifierStage } from '@/features/formats';
import type { SeasonMatch } from '@/features/schedule';
import type { TablesView } from './view';

export interface QualifierRow {
  teamId: string;
  /** Teams level on series and games share a place, and so do those among whom games do not decide. */
  place: number;
  wins: number;
  losses: number;
  gamesWon: number;
  gamesLost: number;
}

export type SectionId = 'seeded' | 'swiss' | 'final' | 'places' | 'order';
export interface QualifierSection { id: SectionId; rows: QualifierRow[]; lines: CutLine[] }

type Record = Omit<QualifierRow, 'place'>;

function recordOf(teamId: string, matches: readonly SeasonMatch[]): Record {
  const out: Record = { teamId, wins: 0, losses: 0, gamesWon: 0, gamesLost: 0 };
  for (const m of matches) {
    if (m.a !== teamId && m.b !== teamId) continue;
    if (m.status === 'bye') { out.wins++; continue; }
    if (m.status !== 'done') continue;
    const [own, other] = m.a === teamId ? [m.scoreA, m.scoreB] : [m.scoreB, m.scoreA];
    out.gamesWon += own ?? 0;
    out.gamesLost += other ?? 0;
    if (m.winnerId === teamId) out.wins++; else if (m.winnerId) out.losses++;
  }
  return out;
}

const byResults = (a: Record, b: Record) => b.wins - a.wins || a.losses - b.losses || (b.gamesWon - b.gamesLost) - (a.gamesWon - a.gamesLost);

/** Best first; `rows` come in seed order, which breaks what the results leave level. `from`: the first place the table decides. */
function ranked(rows: readonly Record[], from = 1): QualifierRow[] {
  const sorted = [...rows].sort(byResults);
  return sorted.map((r) => ({ ...r, place: from + sorted.findIndex((x) => byResults(x, r) === 0) }));
}

/**
 * The Swiss field once it has played: the teams level at its cut stand together, by seed as in the
 * chart's box. Undecided, they share a place and no line runs through them; decided, the chosen
 * stand over the line and the rest share the place under it.
 */
function atCut(q: Qualifier, rows: QualifierRow[]): Pick<QualifierSection, 'rows' | 'lines'> {
  const lines = [line(ON, 'qualifierFinal'), last(rows.length, 'places')];
  const tie = swissOver(q.matches) ? q.tiebreak : null;
  if (!tie) return { rows, lines };
  const first = rows.findIndex((r) => tie.teams.includes(r.teamId));
  const level = tie.teams.map((id) => rows.find((r) => r.teamId === id)!);
  const on = tie.decided ? level.filter((r) => tie.advanced.includes(r.teamId)) : [];
  const off = level.filter((r) => !on.includes(r));
  return {
    rows: [
      ...rows.slice(0, first), ...on.map((r) => ({ ...r, place: first + 1 })), ...off.map((r) => ({ ...r, place: first + on.length + 1 })),
      ...rows.slice(first + level.length),
    ],
    lines: tie.decided ? lines : [],
  };
}

/**
 * The matches for places, which carry the Swiss record on. Once their rounds are over, teams level on
 * series play on among themselves (`tb`): then those matches decide between them, not the games.
 */
function places(q: Qualifier, ids: readonly string[], record: (id: string) => Record): QualifierRow[] {
  const mine = q.matches.filter((m) => m.stage === 'P');
  const extra = mine.filter((m) => m.slot === 'tb' && m.state === 'played').sort((a, b) => a.round - b.round);
  const over = mine.length > 0 && mine.every((m) => m.slot === 'tb' || m.state === 'played');
  if (!over) return ranked(ids.map(record), FIRST_OF_PLACES);
  const rounds = [...new Set(extra.map((m) => m.round))];
  // Won, sat out, lost: round by round.
  const road = (id: string) => rounds.map((n) => { const m = extra.find((x) => x.round === n && (x.a === id || x.b === id)); return !m ? 1 : (m.a === id) === (m.sa > m.sb) ? 0 : 2; }).join('');
  const rows = ids.map((id) => {
    const r = record(id);
    const own = extra.filter((m) => m.a === id || m.b === id);
    const won = own.filter((m) => (m.a === id) === (m.sa > m.sb)).length;
    return { r, road: road(id), wins: r.wins - won, losses: r.losses - (own.length - won) };
  });
  const order = (a: (typeof rows)[number], b: (typeof rows)[number]) => b.wins - a.wins || a.losses - b.losses || a.road.localeCompare(b.road);
  const sorted = [...rows].sort(order);
  return sorted.map((x) => ({ ...x.r, place: FIRST_OF_PLACES + sorted.findIndex((y) => order(y, x) === 0) }));
}

const line = (after: number, kind: 'lan' | 'qualifierFinal'): CutLine => ({ after, kind, tone: 'in' });
/** Under the whole table: what waits for the teams that do not go on. */
const last = (rows: number, kind: 'qualifierFinal' | 'places' | 'out'): CutLine => ({ after: rows, kind, tone: kind === 'out' ? 'out' : 'step' });
/** The seeded four and the final each send two on; places 7 and on follow the six of the two groups of four. */
const ON = 2;
const FIRST_OF_PLACES = 7;

function finalOrder(q: Qualifier, record: (id: string) => Record): QualifierSection {
  const lan = q.placements.filter((p) => p.lan).length;
  return { id: 'order', rows: q.placements.map((p) => ({ ...record(p.teamId), place: p.place })), lines: lan ? [line(lan, 'lan'), last(q.placements.length, 'out')] : [] };
}

/**
 * The whole field in one list by what every match has given so far, seeded and Swiss together (they play at
 * one pace); once every place is certain, in the final order. For a short table that has room for one list.
 */
export function qualifierRecords(view: TablesView): QualifierRow[] {
  const { qualifier } = view;
  if (!qualifier?.view) return [];
  const [first] = qualifierSections(view);
  if (first.id === 'order') return first.rows;
  const { matches } = view.schedule.season;
  return ranked(qualifier.field.map((id) => recordOf(id, matches.filter((m) => m.id in qualifier.stageOf))));
}

export function qualifierSections({ schedule: { season }, qualifier }: TablesView): QualifierSection[] {
  const q = qualifier?.view;
  if (!q) return [];
  const { field, stageOf } = qualifier;
  const of = (...stages: QualifierStage[]) => season.matches.filter((m) => stages.includes(stageOf[m.id]));
  const records = (ids: readonly string[], ...stages: QualifierStage[]) => { const list = of(...stages); return ids.map((id) => recordOf(id, list)); };
  if (q.placements.length === field.length && q.placements.every((p) => p.round <= q.after)) return [finalOrder(q, (id) => records([id], 'A', 'B', 'F', 'P')[0])];

  const others = field.filter((id) => !q.groupA.includes(id));
  const seeded: QualifierSection = { id: 'seeded', rows: ranked(records(field.filter((id) => q.groupA.includes(id)), 'A')), lines: [line(ON, 'lan'), last(q.groupA.length, 'qualifierFinal')] };
  const finalists = new Set(of('F').flatMap((m) => [m.a, m.b]));
  if (!finalists.size && !of('P').length) return [seeded, { id: 'swiss', ...atCut(q, ranked(records(others, 'B'))) }];
  return [
    seeded,
    { id: 'final', rows: ranked(records(field.filter((id) => finalists.has(id)), 'F')), lines: [line(ON, 'lan'), last(finalists.size, 'out')] },
    { id: 'places', rows: places(q, others.filter((id) => !finalists.has(id)), (id) => records([id], 'B', 'P')[0]), lines: [] },
  ];
}
