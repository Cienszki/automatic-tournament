// Reads of the schedule (server only): the page's rows, and the details of one match for its
// dialog. The functions that take the database handle run on PGlite in tests.

import 'server-only';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import {
  games, getDb, groups, matchCasters, matches, performances, players, scoped, stages, standinRequests, teamMembers, teams, tournaments, users,
  type Db,
} from '@/platform/db';
import { getHeroName } from '@/lib/hero-mapping';
import { buildMatchDetail, type MatchDetail } from './domain/match-detail';
import type { ScheduleRows } from './domain/schedule';

/** Statements `listSchedule` runs, whatever the number of matches. */
export const SCHEDULE_READS = 3;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** Every match of the tournament as the schedule needs it, its teams and its groups. */
export async function listSchedule(db: Db, tournamentId: string): Promise<ScheduleRows> {
  const t = scoped(db, tournamentId);
  const [matchRows, teamRows, groupRows] = await Promise.all([
    t.select({
      id: matches.id, stageKind: stages.kind, groupId: matches.groupId, round: matches.round, matchday: matches.matchday,
      teamAId: matches.teamAId, teamBId: matches.teamBId, bestOf: matches.bestOf, status: matches.status,
      scheduleState: matches.scheduleState, scheduledAt: matches.scheduledAt, completedAt: matches.completedAt,
      scoreA: matches.scoreA, scoreB: matches.scoreB, code: matches.code,
    }).from(matches).innerJoin(stages, and(t.own(stages), eq(stages.id, matches.stageId))).orderBy(asc(matches.id)),
    t.select({ id: teams.id, name: teams.name, logoUrl: teams.logoUrl }).from(teams).orderBy(asc(teams.id)),
    t.select({ id: groups.id, name: groups.name, tier: groups.tier, color: groups.color, position: groups.position }).from(groups).orderBy(asc(groups.position)),
  ]);
  return {
    matches: matchRows.map((m) => ({ ...m, scheduledAt: iso(m.scheduledAt), completedAt: iso(m.completedAt) })),
    teams: teamRows,
    groups: groupRows,
  };
}

/** The schedule's rows, refreshed when a match or a team changes. */
export const getSchedule = cachedQuery(
  (tournamentId: string) => listSchedule(getDb(), tournamentId),
  { name: 'schedule.list', tags: (tournamentId) => tournamentTags(tournamentId, 'matches', 'teams') },
);

/** Statements `readMatchDetail` runs for a match it finds, whatever its number of games. */
export const MATCH_DETAIL_READS = 6;

/**
 * Everything the dialog of one match shows. Null when the tournament has no such match (a match of
 * another tournament included), it was cancelled, or the tournament is a draft.
 */
export async function readMatchDetail(db: Db, tournamentId: string, matchId: string): Promise<MatchDetail | null> {
  const t = scoped(db, tournamentId);
  const [match] = await t.select({
    id: matches.id, teamAId: matches.teamAId, teamBId: matches.teamBId, status: matches.status, draftPenalties: matches.draftPenalties,
  }).from(matches, eq(matches.id, matchId), ne(matches.status, 'void'))
    .innerJoin(tournaments, and(eq(tournaments.id, matches.tournamentId), ne(tournaments.status, 'draft')));
  if (!match) return null;
  const teamIds = [match.teamAId, match.teamBId].filter((id): id is string => id !== null);
  const [gameRows, performanceRows, memberRows, standinRows, casterRows] = await Promise.all([
    t.select({
      id: games.id, number: games.number, dotaMatchId: games.dotaMatchId, radiantTeamId: games.radiantTeamId, direTeamId: games.direTeamId,
      radiantWin: games.radiantWin, isForfeit: games.isForfeit, forfeitTeamId: games.forfeitTeamId, durationSeconds: games.durationSeconds,
    }).from(games, eq(games.matchId, matchId)),
    t.select({
      gameId: performances.gameId, steamId64: performances.steamId64, teamId: performances.teamId, heroId: performances.heroId,
      kills: performances.kills, deaths: performances.deaths, assists: performances.assists, gpm: performances.gpm, xpm: performances.xpm,
      nickname: players.nickname, personaName: players.personaName,
    }).from(performances)
      .innerJoin(games, and(t.own(games), eq(games.id, performances.gameId), eq(games.matchId, matchId)))
      .innerJoin(players, eq(players.steamId64, performances.steamId64)),
    t.select({
      id: teamMembers.id, teamId: teamMembers.teamId, steamId64: teamMembers.steamId64, nickname: teamMembers.nickname, kind: teamMembers.kind,
      position: teamMembers.position, mmr: teamMembers.mmr, leftAt: teamMembers.leftAt,
    }).from(teamMembers, inArray(teamMembers.teamId, teamIds)).orderBy(asc(teamMembers.joinedAt), asc(teamMembers.id)),
    t.select({
      teamId: standinRequests.teamId, steamId64: standinRequests.standinSteamId64, nickname: standinRequests.standinNickname,
      mmr: standinRequests.standinMmr, replacedMemberId: standinRequests.replacedMemberId, games: standinRequests.gameNumbers,
    }).from(standinRequests, eq(standinRequests.matchId, matchId), inArray(standinRequests.status, ['approved', 'appeal_approved']))
      .orderBy(asc(standinRequests.createdAt), asc(standinRequests.id)),
    t.select({
      nickname: users.nickname, displayName: users.displayName, avatarUrl: users.avatarUrl, photoUrl: users.photoUrl,
      streamUrl: users.streamUrl, isMain: matchCasters.isMain,
    }).from(matchCasters, eq(matchCasters.matchId, matchId)).innerJoin(users, eq(users.id, matchCasters.userId))
      .orderBy(asc(matchCasters.addedAt), asc(matchCasters.userId)),
  ]);
  return buildMatchDetail({
    match,
    games: gameRows,
    performances: performanceRows.map(({ heroId, nickname, personaName, ...p }) => ({
      ...p, heroName: heroId ? getHeroName(heroId) : null, profileName: nickname ?? personaName,
    })),
    members: memberRows.map(({ leftAt, ...m }) => ({ ...m, left: leftAt !== null })),
    standins: standinRows,
    casters: casterRows.map((c) => ({
      name: c.nickname?.trim() || c.displayName?.trim() || null, avatarUrl: c.avatarUrl ?? c.photoUrl, streamUrl: c.streamUrl, isMain: c.isMain,
    })),
  });
}

/**
 * The public read of one match's details (/api/v1/matches/detail), built on the given `cachedQuery`
 * so a test can run the production wiring on a fake cache. A null is not stored: ids a crawler
 * makes up never fill the cache, and a draft is public as soon as it is published.
 */
export function createMatchDetailQuery(cached: typeof cachedQuery): (tournamentId: string, matchId: string) => Promise<MatchDetail | null> {
  return cached((tournamentId: string, matchId: string) => readMatchDetail(getDb(), tournamentId, matchId), {
    name: 'schedule.matchDetail',
    tags: (tournamentId) => tournamentTags(tournamentId, 'matches', 'teams', 'stats'),
    cacheNull: false,
    // Bounds what no tag covers: a caster's own profile (platform/cache/changes.ts).
    revalidate: 24 * 60 * 60,
  });
}

export const getMatchDetail = createMatchDetailQuery(cachedQuery);
