// Reads of a tournament's teams (server only). The functions that take the database handle run on
// PGlite in tests; pages call the cached ones.

import 'server-only';
import { asc, eq, isNull } from 'drizzle-orm';
import { standingsPerGroup, type StandingsRows } from '@/features/stats';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, groups, groupTeams, matches, scoped, stages, teamMembers, teams, type Db } from '@/platform/db';
import { recentForm, type FormMatch } from './domain/recent-form';
import { buildTeamList, type GroupRow, type TeamListItem } from './domain/team-list';

/** Statements `listTeams` runs, whatever the number of teams and matches. */
export const TEAM_LIST_READS = 6;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** Every team's place in its group, through the one ranking (formats, by way of stats). */
function placesOf(rows: StandingsRows): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  for (const { groupId, standings } of standingsPerGroup(rows)) {
    if (standings.rows.some((r) => r.record.played > 0)) out.set(groupId, new Map(standings.rows.map((r) => [r.teamId, r.place])));
  }
  return out;
}

/** The public team list. */
export async function listTeams(db: Db, tournamentId: string): Promise<TeamListItem[]> {
  const t = scoped(db, tournamentId);
  const [stageRows, groupRows, groupTeamRows, teamRows, memberRows, matchRows] = await Promise.all([
    t.select({ id: stages.id, position: stages.position, kind: stages.kind, ranking: stages.ranking }).from(stages),
    t.select({ id: groups.id, stageId: groups.stageId, name: groups.name, position: groups.position, tier: groups.tier }).from(groups),
    t.select({ groupId: groupTeams.groupId, teamId: groupTeams.teamId, seed: groupTeams.seed }).from(groupTeams),
    t.select({ id: teams.id, name: teams.name, logoUrl: teams.logoUrl, status: teams.status, captainDiscord: teams.captainDiscord })
      .from(teams).orderBy(asc(teams.id)),
    t.select({
      teamId: teamMembers.teamId, nickname: teamMembers.nickname, kind: teamMembers.kind, position: teamMembers.position,
      mmr: teamMembers.mmr, leftAt: teamMembers.leftAt,
    }).from(teamMembers, isNull(teamMembers.leftAt)).orderBy(asc(teamMembers.joinedAt), asc(teamMembers.id)),
    t.select({
      id: matches.id, groupId: matches.groupId, round: matches.round, kind: matches.kind, replacesMatchId: matches.replacesMatchId,
      teamAId: matches.teamAId, teamBId: matches.teamBId, status: matches.status, scoreA: matches.scoreA, scoreB: matches.scoreB,
      scheduledAt: matches.scheduledAt, completedAt: matches.completedAt,
    }).from(matches),
  ]);
  const stagePosition = new Map(stageRows.map((s) => [s.id, s.position]));
  const groupById = new Map(groupRows.map((g) => [g.id, g]));
  const onlyGroup = (stageId: string) => groupRows.filter((g) => g.stageId === stageId).length === 1;
  const membership = groupTeamRows.flatMap(({ teamId, groupId }): GroupRow[] => {
    const g = groupById.get(groupId);
    if (!g) return [];
    return [{ teamId, groupId, groupName: g.name, tier: g.tier, stagePosition: stagePosition.get(g.stageId) ?? 0, groupPosition: g.position, onlyGroup: onlyGroup(g.stageId) }];
  });
  const formMatches = matchRows.map((m): FormMatch => ({ ...m, scheduledAt: iso(m.scheduledAt), completedAt: iso(m.completedAt) }));
  return buildTeamList({
    teams: teamRows,
    members: memberRows,
    groups: membership,
    places: placesOf({ stages: stageRows, groups: groupRows, groupTeams: groupTeamRows, teams: teamRows, members: memberRows, matches: matchRows }),
    form: recentForm(formMatches),
  });
}

/** A result changes the form (`matches`) and the place (`standings`); stages and groups are `core` data, which every change to them invalidates whole. */
export const getTeamList = cachedQuery(
  (tournamentId: string) => listTeams(getDb(), tournamentId),
  { name: 'teams.list', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'matches', 'standings') },
);

/** Whether the team belongs to the tournament: one statement. */
export async function teamExists(db: Db, tournamentId: string, teamId: string): Promise<boolean> {
  const rows = await scoped(db, tournamentId).select({ id: teams.id }).from(teams, eq(teams.id, teamId)).limit(1);
  return rows.length > 0;
}

/** `teamExists`, cached. A made-up id is asked again each time rather than stored. */
const cachedTeamId = cachedQuery(
  async (tournamentId: string, teamId: string) => ((await teamExists(getDb(), tournamentId, teamId)) ? teamId : null),
  { name: 'teams.exists', tags: (tournamentId) => tournamentTags(tournamentId, 'teams'), cacheNull: false },
);

export const isTeamOf = async (tournamentId: string, teamId: string): Promise<boolean> => (await cachedTeamId(tournamentId, teamId)) !== null;
