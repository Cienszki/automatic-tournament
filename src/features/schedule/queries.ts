// Reads of the schedule (server only): the page's rows, and the details of one match for its
// dialog. The functions that take the database handle run on PGlite in tests.

import 'server-only';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import {
  games, getDb, groups, matchCasters, matches, performances, players, rescheduleRequests, scoped, stages, standinRequests, teamMembers, teams, tournaments, users,
  type Db,
} from '@/platform/db';
import { getHeroName } from '@/lib/hero-mapping';
import { buildMatchDetail, type MatchDetail } from './domain/match-detail';
import type { ScheduleRows, StageRow } from './domain/rows';
import { webAddress } from './domain/web-address';

/** The states of a stand-in request that let the player in. */
const ACCEPTED = ['approved', 'appeal_approved'] as const;
const casterName = (c: { nickname: string | null; displayName: string | null }) => c.nickname?.trim() || c.displayName?.trim() || null;

/** Statements `listSchedule` runs, whatever the number of matches. */
export const SCHEDULE_READS = 7;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** The stages' part of a query's row, from their settings. */
const stageRow = ({ settings, ...stage }: Pick<typeof stages.$inferSelect, 'id' | 'kind' | 'name' | 'position' | 'settings'> & { bestOf: number }): StageRow => ({
  ...stage,
  plannedRounds: 'plannedRounds' in settings ? settings.plannedRounds ?? null : null,
  roundNames: 'roundNames' in settings ? settings.roundNames ?? {} : {},
});

/** Everything Terminarz shows and what the match window needs of the other matches. */
export async function listSchedule(db: Db, tournamentId: string): Promise<ScheduleRows> {
  const t = scoped(db, tournamentId);
  const [matchRows, teamRows, groupRows, stageRows, casterRows, proposalRows, standinRows] = await Promise.all([
    t.select({
      id: matches.id, slug: matches.slug, stageId: matches.stageId, groupId: matches.groupId, round: matches.round, matchday: matches.matchday,
      kind: matches.kind, replacesMatchId: matches.replacesMatchId, teamAId: matches.teamAId, teamBId: matches.teamBId, bestOf: matches.bestOf,
      status: matches.status, scheduleState: matches.scheduleState, scheduledAt: matches.scheduledAt, deadlineAt: matches.deadlineAt,
      completedAt: matches.completedAt, scoreA: matches.scoreA, scoreB: matches.scoreB, winnerTeamId: matches.winnerTeamId, forfeitTeamId: matches.forfeitTeamId,
      bracketSide: matches.bracketSide, bracketPosition: matches.bracketPosition, code: matches.code,
      nextWinnerMatchId: matches.nextWinnerMatchId, nextWinnerSlot: matches.nextWinnerSlot, nextLoserMatchId: matches.nextLoserMatchId, nextLoserSlot: matches.nextLoserSlot,
    }).from(matches).orderBy(asc(matches.id)),
    t.select({ id: teams.id, name: teams.name, logoUrl: teams.logoUrl, status: teams.status }).from(teams).orderBy(asc(teams.id)),
    t.select({ id: groups.id, name: groups.name, tier: groups.tier, color: groups.color, position: groups.position, settings: groups.settings }).from(groups).orderBy(asc(groups.position)),
    t.select({ id: stages.id, kind: stages.kind, name: stages.name, position: stages.position, bestOf: stages.defaultBestOf, settings: stages.settings }).from(stages).orderBy(asc(stages.position)),
    t.select({ matchId: matchCasters.matchId, nickname: users.nickname, displayName: users.displayName, streamUrl: users.streamUrl, isMain: matchCasters.isMain })
      .from(matchCasters).innerJoin(users, eq(users.id, matchCasters.userId)).orderBy(asc(matchCasters.addedAt), asc(matchCasters.userId)),
    t.select({ matchId: rescheduleRequests.matchId, originalAt: rescheduleRequests.originalAt, proposedAt: rescheduleRequests.proposedAt })
      .from(rescheduleRequests, eq(rescheduleRequests.status, 'pending')),
    t.select({ matchId: standinRequests.matchId, teamId: standinRequests.teamId, nickname: standinRequests.standinNickname })
      .from(standinRequests, inArray(standinRequests.status, [...ACCEPTED])).orderBy(asc(standinRequests.createdAt), asc(standinRequests.id)),
  ]);
  return {
    matches: matchRows.map((m) => ({ ...m, scheduledAt: iso(m.scheduledAt), deadlineAt: iso(m.deadlineAt), completedAt: iso(m.completedAt) })),
    teams: teamRows,
    groups: groupRows.map(({ settings, ...g }) => ({ ...g, medalUrl: settings.medalUrl ?? null })),
    stages: stageRows.map(stageRow),
    casters: casterRows.map((c) => ({ matchId: c.matchId, name: casterName(c), streamUrl: webAddress(c.streamUrl), isMain: c.isMain })),
    proposals: proposalRows.map((p) => ({ matchId: p.matchId, originalAt: iso(p.originalAt), proposedAt: p.proposedAt.toISOString() })),
    standins: standinRows,
  };
}

/** The schedule's rows, refreshed when a match or a team changes. */
export const getSchedule = cachedQuery(
  (tournamentId: string) => listSchedule(getDb(), tournamentId),
  {
    name: 'schedule.list',
    tags: (tournamentId) => tournamentTags(tournamentId, 'matches', 'teams'),
    // Bounds what no tag covers: a caster's own name and stream (platform/cache/changes.ts).
    revalidate: 24 * 60 * 60,
  },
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
    }).from(standinRequests, eq(standinRequests.matchId, matchId), inArray(standinRequests.status, [...ACCEPTED]))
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
      name: casterName(c), avatarUrl: c.avatarUrl ?? c.photoUrl, streamUrl: c.streamUrl, isMain: c.isMain,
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
