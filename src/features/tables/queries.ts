// Reads of the tables and the brackets (server only). The matches themselves come from the
// schedule's own cached read; what is read here is what a table needs beside them.

import 'server-only';
import { and, asc, isNull, ne, sql } from 'drizzle-orm';
import type { ScheduleRows } from '@/features/schedule';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, groups, groupTeams, scoped, stages, teamMembers, teams, type Db } from '@/platform/db';
import type { TablesRows, TableStageRow } from './domain/rows';
import { tablesData } from './domain/standings';

/** Statements `listTables` runs, whatever the number of teams and matches. */
export const TABLES_READS = 5;

/** The LAN qualifier's state: its seeded four, who went on, and which part each match is of. The rounds' snapshots are large and stay in the database. */
const QUALIFIER = sql<TableStageRow['qualifier']>`case when ${stages.settings}->>'format' = 'lan-qualifier' then jsonb_build_object(
  'groupA', coalesce(${stages.state}->'lanQualifier'->'groupA', '[]'::jsonb),
  'advanced', ${stages.state}->'lanQualifier'->'advanced',
  'pairings', coalesce((
    select jsonb_agg(jsonb_build_object('matchId', p->'matchId', 'stage', p->'stage', 'slot', p->'slot'))
    from jsonb_path_query(${stages.state}, '$.rounds[*].pairings[*]') p
  ), '[]'::jsonb)) end`;

export async function listTables(db: Db, tournamentId: string): Promise<TablesRows> {
  const t = scoped(db, tournamentId);
  const [stageRows, groupRows, groupTeamRows, memberRows, seedRows] = await Promise.all([
    t.select({ id: stages.id, kind: stages.kind, position: stages.position, ranking: stages.ranking, qualifier: QUALIFIER }).from(stages).orderBy(asc(stages.position)),
    t.select({ id: groups.id, stageId: groups.stageId, name: groups.name, position: groups.position, settings: groups.settings }).from(groups).orderBy(asc(groups.position), asc(groups.id)),
    t.select({ groupId: groupTeams.groupId, teamId: groupTeams.teamId, seed: groupTeams.seed }).from(groupTeams).orderBy(asc(groupTeams.teamId)),
    t.select({ teamId: teamMembers.teamId, mmr: teamMembers.mmr }).from(teamMembers, and(isNull(teamMembers.leftAt), ne(teamMembers.kind, 'coach'))).orderBy(asc(teamMembers.id)),
    t.select({ teamId: teams.id, mmr: teams.seedMmr }).from(teams).orderBy(asc(teams.id)),
  ]);
  return {
    stages: stageRows,
    groups: groupRows.map(({ settings, ...g }) => ({ ...g, highlights: settings.highlights ?? [] })),
    groupTeams: groupTeamRows, members: memberRows, seeds: seedRows,
  };
}

/**
 * Every table and the qualifier, computed when the data changes and not for each page that shows
 * them. `schedule`: the schedule feature's own cached read of the matches, handed in by the page
 * (a feature does not import another one's queries).
 */
export const createTablesQuery = (schedule: (tournamentId: string) => Promise<ScheduleRows>) => cachedQuery(
  async (tournamentId: string) => {
    const [rows, matches] = await Promise.all([listTables(getDb(), tournamentId), schedule(tournamentId)]);
    return tablesData(rows, matches);
  },
  { name: 'tables.all', tags: (tournamentId) => tournamentTags(tournamentId, 'matches', 'teams', 'standings') },
);
