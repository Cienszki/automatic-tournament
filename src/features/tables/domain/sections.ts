// The LAN qualifier's tables at this moment: the seeded four and the Swiss field while they play;
// then the seeded four (decided), the qualifier's final and the matches for places 7 and on; once
// every place is certain, the final order alone. Each with the line that sends teams on. The
// qualifier has no points: teams stand by series, then games, then seed, as its format says. Pure.

import type { CutLine, Qualifier, QualifierStage } from '@/features/formats';
import type { SeasonMatch } from '@/features/schedule';
import type { TablesView } from './view';

export interface QualifierRow {
  teamId: string;
  /** Teams level on series and games share a place. */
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

const line = (after: number, kind: 'lan' | 'qualifierFinal'): CutLine => ({ after, kind, tone: 'in' });
/** The seeded four and the final each send two on; places 7 and on follow the six of the two groups of four. */
const ON = 2;
const FIRST_OF_PLACES = 7;

function finalOrder(q: Qualifier, record: (id: string) => Record): QualifierSection {
  const lan = q.placements.filter((p) => p.lan).length;
  return { id: 'order', rows: q.placements.map((p) => ({ ...record(p.teamId), place: p.place })), lines: lan ? [line(lan, 'lan')] : [] };
}

export function qualifierSections({ schedule: { season }, qualifier }: TablesView): QualifierSection[] {
  const q = qualifier?.view;
  if (!q) return [];
  const { field, stageOf } = qualifier;
  const of = (...stages: QualifierStage[]) => season.matches.filter((m) => stages.includes(stageOf[m.id]));
  const records = (ids: readonly string[], ...stages: QualifierStage[]) => { const list = of(...stages); return ids.map((id) => recordOf(id, list)); };
  if (q.placements.length === field.length && q.placements.every((p) => p.round <= q.after)) return [finalOrder(q, (id) => records([id], 'A', 'B', 'F', 'P')[0])];

  const others = field.filter((id) => !q.groupA.includes(id));
  const seeded: QualifierSection = { id: 'seeded', rows: ranked(records(field.filter((id) => q.groupA.includes(id)), 'A')), lines: [line(ON, 'lan')] };
  const finalists = new Set(of('F').flatMap((m) => [m.a, m.b]));
  if (!finalists.size && !of('P').length) return [seeded, { id: 'swiss', rows: ranked(records(others, 'B')), lines: [line(ON, 'qualifierFinal')] }];
  return [
    seeded,
    { id: 'final', rows: ranked(records(field.filter((id) => finalists.has(id)), 'F')), lines: [line(ON, 'lan')] },
    // The matches for places carry the Swiss record on.
    { id: 'places', rows: ranked(records(others.filter((id) => !finalists.has(id)), 'B', 'P'), FIRST_OF_PLACES), lines: [] },
  ];
}
