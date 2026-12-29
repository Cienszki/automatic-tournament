// What every page of Tabela is drawn from: the tournament's matches (the schedule's view), its
// tables with their marks and lines, the qualifier and the bracket. Computed once for a page. Pure.

import { cutLines, placeMarks, tieNotes, type CutLine, type PlaceMark, type Qualifier, type StandingRow, type TieNote } from '@/features/formats';
import type { ScheduleView, SeasonMatch } from '@/features/schedule';
import { bracketAhead, bracketMatches } from './bracket';
import { shapeOf, type StageSettings, type TablesShape } from './door';
import { sentByMarks, type TablesData } from './standings';

export interface GroupView {
  id: string;
  /** Its address: `/tables/<slug>`. */
  slug: string;
  name: string;
  /** A division's own colour; null in a tournament of groups. */
  color: string | null;
  medalUrl: string | null;
  rows: StandingRow[];
  marks: (PlaceMark | null)[];
  lines: CutLine[];
  ties: Map<string, TieNote>;
}

export interface TablesView {
  schedule: ScheduleView;
  shape: TablesShape;
  /** How the first tab is called: a league has divisions, a single group is just a table. */
  kind: 'divisions' | 'groups' | 'table';
  /** Whether the teams are in their groups (a Swiss: its first round is paired). */
  drawn: boolean;
  groups: GroupView[];
  qualifier: TablesData['qualifier'];
  bracket: SeasonMatch[];
  champion: TablesData['champion'];
}

export function buildTablesView(schedule: ScheduleView, data: TablesData, stages: readonly StageSettings[]): TablesView {
  const { season } = schedule;
  const shape = shapeOf(stages);
  const league = season.format === 'league';
  const order = new Map(season.groups.map((g, i) => [g.id, i]));
  const tables = [...data.tables].sort((a, b) => (order.get(a.groupId) ?? 0) - (order.get(b.groupId) ?? 0));
  const ahead = bracketAhead(season, shape, sentByMarks(tables));
  const groups = tables.flatMap((x): GroupView[] => {
    const group = season.groups[order.get(x.groupId) ?? -1];
    if (!group) return [];
    const groupsOfStage = tables.filter((y) => y.stageId === x.stageId).length;
    return [{
      id: group.id, slug: group.slug, name: group.name, color: league ? group.color : null, medalUrl: group.medalUrl, rows: x.rows,
      marks: placeMarks(x.highlights, x.rows.length), ties: tieNotes(x.rows),
      lines: cutLines({ highlights: x.highlights, rows: x.rows.length, league, groups: groupsOfStage, bracket: ahead }),
    }];
  });
  return {
    schedule, shape, groups, qualifier: data.qualifier, bracket: bracketMatches(season, shape), champion: data.champion,
    kind: groups.length < 2 ? 'table' : league ? 'divisions' : 'groups',
    drawn: shape.swiss ? season.matches.some((m) => m.stageKind === 'swiss') : groups.some((g) => g.rows.length > 0),
  };
}

/** How far a group is: a league with matches to play its matchday, otherwise its matches played of all. */
export type GroupProgress = { kind: 'matchday' | 'played'; n: number; of: number };

export function groupProgress({ schedule: { season } }: TablesView, groupId: string): GroupProgress | null {
  const mine = season.matches.filter((m) => m.groupId === groupId && m.status !== 'bye' && m.kind === 'regular');
  if (!mine.length) return null;
  const done = mine.filter((m) => m.status === 'done').length;
  const days = [...new Set(mine.flatMap((m) => (m.matchday === null ? [] : [m.matchday])))].sort((a, b) => a - b);
  const last = days[days.length - 1];
  if (season.format !== 'league' || days.length < 2 || done === mine.length) return { kind: 'played', n: done, of: mine.length };
  return { kind: 'matchday', n: days.find((d) => mine.some((m) => m.matchday === d && m.status !== 'done')) ?? last, of: last };
}

/** The match two teams of a group play, a replay over the one it replaced; null when they have none. */
export function meeting({ schedule: { season } }: TablesView, groupId: string, a: string, b: string): SeasonMatch | null {
  const mine = season.matches.filter((m) => m.groupId === groupId && m.kind !== 'tiebreak' && m.kind !== 'showmatch' && ((m.a === a && m.b === b) || (m.a === b && m.b === a)));
  return mine.find((m) => m.replacedBy === null) ?? mine[0] ?? null;
}

/** Whether a qualifier can be drawn as a chart (its field may be one the format cannot pair). */
export const chartable = (view: TablesView): view is TablesView & { qualifier: { view: Qualifier } } => view.qualifier?.view != null;
