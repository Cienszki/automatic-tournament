// The tables themselves, computed once per change of the data (the query stores the result): every
// group's standings by the stage's ranking rules (`computeStandings`, the only ranking there is),
// and the LAN qualifier with its projected shape. Pure.

import { buildQualifier, type Highlight, type Qualifier, type QualifierResult, type StandingRow } from '@/features/formats';
import type { ScheduleRows } from '@/features/schedule';
import { standingsPerGroup } from '@/features/stats';
import type { TablesRows, TableStageRow } from './rows';

export interface GroupTable {
  groupId: string;
  stageId: string;
  highlights: Highlight[];
  rows: StandingRow[];
}

export interface TablesData {
  /** Every group in the order of its stage; before the draw without rows. */
  tables: GroupTable[];
  qualifier: {
    /** Null while nothing is paired, and for a field the format cannot pair. */
    view: Qualifier | null;
    /** The qualifier's teams, best seed first. */
    field: string[];
    /** Which part of the qualifier each match belongs to. */
    stageOf: Record<string, QualifierResult['stage']>;
  } | null;
}

/** How many teams the organizer's marks send to the bracket, from all the groups of the stage together. */
export const sentByMarks = (tables: readonly GroupTable[]): number =>
  tables.filter((t) => t.stageId === tables[0].stageId).flatMap((t) => t.highlights).reduce((n, h) => n + (h.from === 'top' ? h.count : 0), 0);

type MatchRow = ScheduleRows['matches'][number];
type Known = Pick<ScheduleRows, 'matches' | 'teams'>;

/** Best seed first: the MMR a team was seeded with, then its name. */
function seedOrder(ids: readonly string[], { seeds }: TablesRows, { teams }: Known): string[] {
  const mmr = new Map(seeds.map((s) => [s.teamId, s.mmr ?? -1]));
  const name = new Map(teams.map((t) => [t.id, t.name]));
  return [...ids].sort((a, b) => (mmr.get(b) ?? -1) - (mmr.get(a) ?? -1) || (name.get(a) ?? '').localeCompare(name.get(b) ?? '', 'pl'));
}

function winnerOf(m: MatchRow): string | null {
  if (m.winnerTeamId) return m.winnerTeamId;
  const [a, b] = [m.scoreA ?? 0, m.scoreB ?? 0];
  return a === b ? null : a > b ? m.teamAId : m.teamBId;
}

/** The qualifier's paired matches as the format's engine reads them. */
function results(stage: TableStageRow, matches: readonly MatchRow[]): QualifierResult[] {
  const byId = new Map(matches.map((m) => [m.id, m]));
  return (stage.qualifier?.pairings ?? []).flatMap((p): QualifierResult[] => {
    const m = byId.get(p.matchId);
    const a = m?.teamAId ?? m?.teamBId;
    if (!m || !a || !p.stage || m.status === 'void') return [];
    const bye = m.status === 'bye';
    const done = bye || m.status === 'completed';
    return [{
      id: m.id, stage: p.stage, round: m.round, ...(p.slot ? { slot: p.slot as QualifierResult['slot'] } : {}),
      a, b: bye ? null : m.teamBId, sa: done ? m.scoreA ?? 0 : 0, sb: done ? m.scoreB ?? 0 : 0, done, winner: !done ? null : bye ? a : winnerOf(m),
    }];
  });
}

/** Who went on from the Swiss part: the organizer's own decision, else whoever the qualifier's final was paired with. */
function advancedOf(stage: TableStageRow, real: readonly QualifierResult[], field: readonly string[]): string[] | null {
  const { groupA, advanced } = stage.qualifier!;
  if (advanced?.length) return advanced;
  const four = groupA.length === 4 ? groupA : field.slice(0, 4);
  const finalists = [...new Set(real.filter((m) => m.stage === 'F').flatMap((m) => [m.a, m.b]))].filter((id): id is string => !!id && !four.includes(id));
  return finalists.length === 2 ? finalists : null;
}

function qualifierOf(rows: TablesRows, known: Known): TablesData['qualifier'] {
  const stage = rows.stages.find((s) => s.qualifier);
  if (!stage) return null;
  const groups = new Set(rows.groups.filter((g) => g.stageId === stage.id).map((g) => g.id));
  const field = seedOrder([...new Set(rows.groupTeams.filter((x) => groups.has(x.groupId)).map((x) => x.teamId))], rows, known);
  const real = results(stage, known.matches);
  let view: Qualifier | null = null;
  // The projection throws on a field it cannot pair (fewer than eight teams); the page shows its tables then.
  if (real.length) try { view = buildQualifier(field, stage.qualifier!.groupA, real, { advanced: advancedOf(stage, real, field) }); } catch { view = null; }
  return { view, field, stageOf: Object.fromEntries(real.map((m) => [m.id, m.stage])) };
}

export function tablesData(rows: TablesRows, known: Known): TablesData {
  const highlights = new Map(rows.groups.map((g) => [g.id, g.highlights]));
  const standings = standingsPerGroup({
    stages: rows.stages, groups: rows.groups, groupTeams: rows.groupTeams, teams: known.teams, matches: known.matches,
    members: rows.members.map((m) => ({ ...m, kind: 'player', leftAt: null })),
  });
  return {
    tables: standings.map((s) => ({ groupId: s.groupId, stageId: s.stageId, highlights: highlights.get(s.groupId) ?? [], rows: s.standings.rows })),
    qualifier: qualifierOf(rows, known),
  };
}
