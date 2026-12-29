// Reads of a tournament's teams (server only). The function that takes the database handle runs on
// PGlite in tests; pages call the cached one. Everything Drużyny shows is built from these rows and
// the stats feature's dataset (domain/season.ts).

import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, groups, groupTeams, matches, players, scoped, stages, teamMembers, teams, type Db } from '@/platform/db';
import { teamCrestSchema } from '@/platform/db/schema/json';
import type { TeamsRows } from './domain/season';

/** Statements `readTeams` runs, whatever the number of teams and matches. */
export const TEAMS_READS = 6;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

// The columns are named one by one because these tables hold private data next to public data: a team's
// average MMR for seeding, why it was banned and by whom, the screenshot that proves a player's MMR.
const TEAM_COLUMNS = {
  id: teams.id, name: teams.name, tag: teams.tag, motto: teams.motto, logoUrl: teams.logoUrl, crest: teams.crest, status: teams.status,
  captainDiscord: teams.captainDiscord, registeredAt: teams.registeredAt,
};

const MEMBER_COLUMNS = {
  id: teamMembers.id, teamId: teamMembers.teamId, steamId64: teamMembers.steamId64, kind: teamMembers.kind, position: teamMembers.position,
  nickname: teamMembers.nickname, mmr: teamMembers.mmr, profileUrl: teamMembers.profileUrl, smurfAccounts: teamMembers.smurfAccounts,
  joinedAt: teamMembers.joinedAt, leftAt: teamMembers.leftAt,
  avatarUrl: sql<string | null>`coalesce(${players.avatarFullUrl}, ${players.avatarMediumUrl}, ${players.avatarUrl})`, topHeroes: players.topHeroes,
};

const MATCH_COLUMNS = {
  id: matches.id, stageId: matches.stageId, groupId: matches.groupId, round: matches.round, matchday: matches.matchday, teamAId: matches.teamAId,
  teamBId: matches.teamBId, bestOf: matches.bestOf, status: matches.status, scheduledAt: matches.scheduledAt, completedAt: matches.completedAt,
  scoreA: matches.scoreA, scoreB: matches.scoreB, forfeitTeamId: matches.forfeitTeamId, bracketSide: matches.bracketSide,
  nextWinnerMatchId: matches.nextWinnerMatchId,
};

/** The teams of a tournament with everyone in them (those who left too), its stages, groups and matches. */
export async function readTeams(db: Db, tournamentId: string): Promise<TeamsRows> {
  const t = scoped(db, tournamentId);
  const [teamRows, memberRows, stageRows, groupRows, groupTeamRows, matchRows] = await Promise.all([
    t.select(TEAM_COLUMNS).from(teams).orderBy(asc(teams.registeredAt), asc(teams.id)),
    t.select(MEMBER_COLUMNS).from(teamMembers).leftJoin(players, eq(players.steamId64, teamMembers.steamId64)).orderBy(asc(teamMembers.joinedAt), asc(teamMembers.id)),
    t.select({ id: stages.id, position: stages.position, kind: stages.kind, status: stages.status }).from(stages).orderBy(asc(stages.position)),
    t.select({ id: groups.id, stageId: groups.stageId, name: groups.name }).from(groups).orderBy(asc(groups.position)),
    t.select({ groupId: groupTeams.groupId, teamId: groupTeams.teamId }).from(groupTeams),
    t.select(MATCH_COLUMNS).from(matches).orderBy(asc(matches.id)),
  ]);
  return {
    // The colour goes into the page's styles, so a value the schema does not know counts as missing.
    teams: teamRows.map((x) => ({ ...x, crest: teamCrestSchema.safeParse(x.crest).data ?? null, registeredAt: x.registeredAt.toISOString() })),
    members: memberRows.map(({ topHeroes, ...m }) => ({
      ...m, joinedAt: m.joinedAt.toISOString(), leftAt: iso(m.leftAt), pubs: topHeroes && { overall: topHeroes.overall, recent: topHeroes.recent },
    })),
    stages: stageRows, groups: groupRows, groupTeams: groupTeamRows,
    matches: matchRows.map((m) => ({ ...m, scheduledAt: iso(m.scheduledAt), completedAt: iso(m.completedAt) })),
  };
}

/** Stages and groups are `core` data, which every change to them invalidates whole. */
export const getTeams = cachedQuery(
  (tournamentId: string) => readTeams(getDb(), tournamentId),
  { name: 'teams.rows', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'matches') },
);
