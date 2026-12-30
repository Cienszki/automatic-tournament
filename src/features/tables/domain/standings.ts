// The tables themselves, computed once per change of the data (the query stores the result): every
// group's standings by the stage's ranking rules (`computeStandings`, the only ranking there is),
// and the LAN qualifier with its projected shape. Pure.

import { buildQualifier, championOf, qualifierResults, sentOn, type Highlight, type Qualifier, type QualifierResult, type RankingRules, type StandingRow } from '@/features/formats';
import type { ScheduleRows } from '@/features/schedule';
import { standingsPerGroup } from '@/features/stats';
import type { TablesRows } from './rows';

export interface GroupTable {
  groupId: string;
  stageId: string;
  highlights: Highlight[];
  /** The rules that order teams level on points. */
  tiebreakers: RankingRules['tiebreakers'];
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
  /** The team that won the bracket; null until its final is won. */
  champion: string | null;
}

/** How many teams the organizer's marks send to the bracket, from all the groups of the stage together. */
export const sentByMarks = (tables: readonly GroupTable[]): number =>
  tables.filter((t) => t.stageId === tables[0].stageId).flatMap((t) => t.highlights).reduce((n, h) => n + (h.from === 'top' ? h.count : 0), 0);

type Known = Pick<ScheduleRows, 'matches' | 'teams'>;

/** Best seed first: the MMR a team was seeded with, then its name. */
function seedOrder(ids: readonly string[], { seeds }: TablesRows, { teams }: Known): string[] {
  const mmr = new Map(seeds.map((s) => [s.teamId, s.mmr ?? -1]));
  const name = new Map(teams.map((t) => [t.id, t.name]));
  return [...ids].sort((a, b) => (mmr.get(b) ?? -1) - (mmr.get(a) ?? -1) || (name.get(a) ?? '').localeCompare(name.get(b) ?? '', 'pl'));
}

function qualifierOf(rows: TablesRows, known: Known): TablesData['qualifier'] {
  const stage = rows.stages.find((s) => s.qualifier);
  if (!stage) return null;
  const groups = new Set(rows.groups.filter((g) => g.stageId === stage.id).map((g) => g.id));
  const field = seedOrder([...new Set(rows.groupTeams.filter((x) => groups.has(x.groupId)).map((x) => x.teamId))], rows, known);
  const four = stage.qualifier!.groupA.length === 4 ? stage.qualifier!.groupA : field.slice(0, 4);
  const real = qualifierResults(known.matches.filter((m) => m.stageId === stage.id), field.length - four.length);
  let view: Qualifier | null = null;
  // The projection throws on a field it cannot pair (fewer than eight teams); the page shows its tables then.
  if (real.length) try { view = buildQualifier(field, stage.qualifier!.groupA, real, { advanced: sentOn(stage.qualifier!.advanced, real, four) }); } catch { view = null; }
  return { view, field, stageOf: Object.fromEntries(real.map((m) => [m.id, m.stage])) };
}

/** The bracket's winner, by the rule the prizes read too. */
function champion({ stages }: TablesRows, { matches }: Known): string | null {
  const brackets = new Set(stages.filter((s) => s.kind === 'bracket').map((s) => s.id));
  return championOf(matches.filter((m) => brackets.has(m.stageId)));
}

export function tablesData(rows: TablesRows, known: Known): TablesData {
  const highlights = new Map(rows.groups.map((g) => [g.id, g.highlights]));
  const standings = standingsPerGroup({
    stages: rows.stages, groups: rows.groups, groupTeams: rows.groupTeams, teams: known.teams, matches: known.matches,
    members: rows.members.map((m) => ({ ...m, kind: 'player', leftAt: null })),
  });
  return {
    tables: standings.map((s) => ({ groupId: s.groupId, stageId: s.stageId, highlights: highlights.get(s.groupId) ?? [], tiebreakers: s.rules.tiebreakers, rows: s.standings.rows })),
    qualifier: qualifierOf(rows, known),
    champion: champion(rows, known),
  };
}
