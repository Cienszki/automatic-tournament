// Reads of the schedule (server only): the page's rows, and the details of one match for its
// window. The functions that take the database handle run on PGlite in tests.

import 'server-only';
import { and, asc, eq, inArray, min, ne, or, sql } from 'drizzle-orm';
import { teamSlugs } from '@/features/site';
import { tournamentHref, type TournamentShellRow } from '@/features/tournaments';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import {
  games, getDb, groups, matchCasters, matches, performances, players, rescheduleRequests, scoped, stages, standinRequests, teamMembers, teams, tournaments, users,
  type Db,
} from '@/platform/db';
import { webAddress } from '@/platform/text';
import { buildMatchDetail, type MatchDetail } from './domain/match-detail';
import type { ScheduleRows, StageRow } from './domain/rows';
import { buildView, type ScheduleView } from './domain/view';

/** The states of a stand-in request that let the player in. */
const ACCEPTED = ['approved', 'appeal_approved'] as const;
/** The nickname a caster set. An account's own name may be a person's real one (Google's is): it is never shown. */
const casterName = (c: { nickname: string | null }) => c.nickname?.trim() || null;

/** Statements `listSchedule` runs, whatever the number of matches. */
export const SCHEDULE_READS = 8;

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
  const [matchRows, teamRows, groupRows, stageRows, casterRows, proposalRows, standinRows, startRows] = await Promise.all([
    t.select({
      id: matches.id, slug: matches.slug, stageId: matches.stageId, groupId: matches.groupId, round: matches.round, matchday: matches.matchday,
      kind: matches.kind, replacesMatchId: matches.replacesMatchId, teamAId: matches.teamAId, teamBId: matches.teamBId, bestOf: matches.bestOf,
      status: matches.status, scheduleState: matches.scheduleState, scheduledAt: matches.scheduledAt, deadlineAt: matches.deadlineAt,
      completedAt: matches.completedAt, scoreA: matches.scoreA, scoreB: matches.scoreB, winnerTeamId: matches.winnerTeamId, forfeitTeamId: matches.forfeitTeamId,
      bracketSide: matches.bracketSide, bracketPosition: matches.bracketPosition, code: matches.code,
      nextWinnerMatchId: matches.nextWinnerMatchId, nextWinnerSlot: matches.nextWinnerSlot, nextLoserMatchId: matches.nextLoserMatchId, nextLoserSlot: matches.nextLoserSlot,
    }).from(matches).orderBy(asc(matches.id)),
    t.select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl, status: teams.status, registeredAt: teams.registeredAt }).from(teams).orderBy(asc(teams.id)),
    t.select({ id: groups.id, name: groups.name, tier: groups.tier, color: groups.color, position: groups.position, settings: groups.settings }).from(groups).orderBy(asc(groups.position)),
    t.select({ id: stages.id, kind: stages.kind, name: stages.name, position: stages.position, bestOf: stages.defaultBestOf, settings: stages.settings }).from(stages).orderBy(asc(stages.position)),
    t.select({ matchId: matchCasters.matchId, nickname: users.nickname, streamUrl: users.streamUrl, isMain: matchCasters.isMain })
      .from(matchCasters).innerJoin(users, eq(users.id, matchCasters.userId)).orderBy(asc(matchCasters.addedAt), asc(matchCasters.userId)),
    t.select({ matchId: rescheduleRequests.matchId, teamId: rescheduleRequests.teamId, originalAt: rescheduleRequests.originalAt, proposedAt: rescheduleRequests.proposedAt })
      .from(rescheduleRequests, eq(rescheduleRequests.status, 'pending')),
    t.select({ matchId: standinRequests.matchId, teamId: standinRequests.teamId, nickname: standinRequests.standinNickname })
      .from(standinRequests, inArray(standinRequests.status, [...ACCEPTED])).orderBy(asc(standinRequests.createdAt), asc(standinRequests.id)),
    // A forfeited game's time is when somebody entered it, not a time of play.
    t.select({ matchId: games.matchId, at: min(games.startedAt) }).from(games, eq(games.isForfeit, false)).groupBy(games.matchId),
  ]);
  const slugs = teamSlugs(teamRows);
  const starts = new Map(startRows.map((g) => [g.matchId, iso(g.at)]));
  return {
    matches: matchRows.map((m) => ({ ...m, firstGameAt: starts.get(m.id) ?? null, scheduledAt: iso(m.scheduledAt), deadlineAt: iso(m.deadlineAt), completedAt: iso(m.completedAt) })),
    teams: teamRows.map(({ id, name, tag, logoUrl, status }) => ({ id, slug: slugs.get(id)!, name, tag, logoUrl, status })),
    groups: groupRows.map(({ settings, ...g }) => ({ ...g, medalUrl: settings.medalUrl ?? null })),
    stages: stageRows.map(stageRow),
    casters: casterRows.map((c) => ({ matchId: c.matchId, name: casterName(c), streamUrl: webAddress(c.streamUrl), isMain: c.isMain })),
    proposals: proposalRows.map((p) => ({ matchId: p.matchId, teamId: p.teamId, originalAt: iso(p.originalAt), proposedAt: p.proposedAt.toISOString() })),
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

/** The schedule cut and named by the tournament's own settings: what every page of it, the live endpoint and the search start from. */
export async function getScheduleView(shell: TournamentShellRow): Promise<ScheduleView> {
  const { locale, timeZone, theme, name, formatPreset: format, settings, presentation } = shell;
  return buildView(await getSchedule(shell.id), {
    format, captainsSchedule: settings.scheduling.method === 'captain', locale, timeZone, theme, name,
    base: tournamentHref(shell), streamUrl: presentation.links.twitch ?? null,
  });
}

/** A player's picture on Steam: the medium one, as the statistics take it. */
const STEAM_PICTURE = sql<string | null>`coalesce(${players.avatarMediumUrl}, ${players.avatarFullUrl}, ${players.avatarUrl})`;

/** Statements `readMatchDetail` runs for a match it finds, whatever its number of games. */
export const MATCH_DETAIL_READS = 7;

/**
 * Everything the window of one match shows beyond its row in the schedule. Null when the tournament
 * has no such match (a match of another tournament included), it was cancelled, or the tournament is
 * a draft.
 */
export async function readMatchDetail(db: Db, tournamentId: string, matchId: string): Promise<MatchDetail | null> {
  const t = scoped(db, tournamentId);
  const [[match], feeders] = await Promise.all([
    t.select({ id: matches.id, teamAId: matches.teamAId, teamBId: matches.teamBId, status: matches.status, draftPenalties: matches.draftPenalties })
      .from(matches, eq(matches.id, matchId), ne(matches.status, 'void'))
      .innerJoin(tournaments, and(eq(tournaments.id, matches.tournamentId), ne(tournaments.status, 'draft'))),
    // The matches an open slot waits for: the window shows who may come from them.
    t.select({ a: matches.teamAId, b: matches.teamBId }).from(matches, or(eq(matches.nextWinnerMatchId, matchId), eq(matches.nextLoserMatchId, matchId))),
  ]);
  if (!match) return null;
  const open = !match.teamAId || !match.teamBId;
  const teamIds = [match.teamAId, match.teamBId, ...(open ? feeders.flatMap((f) => [f.a, f.b]) : [])].filter((id): id is string => id !== null);
  const [gameRows, performanceRows, memberRows, standinRows, casterRows] = await Promise.all([
    t.select({
      id: games.id, number: games.number, dotaMatchId: games.dotaMatchId, radiantTeamId: games.radiantTeamId, direTeamId: games.direTeamId,
      radiantWin: games.radiantWin, isForfeit: games.isForfeit, forfeitTeamId: games.forfeitTeamId, durationSeconds: games.durationSeconds, picksBans: games.picksBans,
    }).from(games, eq(games.matchId, matchId)),
    t.select({
      gameId: performances.gameId, steamId64: performances.steamId64, teamId: performances.teamId, heroId: performances.heroId,
      kills: performances.kills, deaths: performances.deaths, assists: performances.assists, lastHits: performances.lastHits,
      heroDamage: performances.heroDamage, towerDamage: performances.towerDamage, netWorth: performances.netWorth,
      nickname: players.nickname, personaName: players.personaName,
    }).from(performances)
      .innerJoin(games, and(t.own(games), eq(games.id, performances.gameId), eq(games.matchId, matchId)))
      .innerJoin(players, eq(players.steamId64, performances.steamId64)),
    t.select({
      id: teamMembers.id, teamId: teamMembers.teamId, steamId64: teamMembers.steamId64, nickname: teamMembers.nickname, kind: teamMembers.kind,
      position: teamMembers.position, mmr: teamMembers.mmr, joinedAt: teamMembers.joinedAt, leftAt: teamMembers.leftAt, avatarUrl: STEAM_PICTURE,
    }).from(teamMembers, inArray(teamMembers.teamId, teamIds)).leftJoin(players, eq(players.steamId64, teamMembers.steamId64))
      .orderBy(asc(teamMembers.joinedAt), asc(teamMembers.id)),
    t.select({
      teamId: standinRequests.teamId, steamId64: standinRequests.standinSteamId64, nickname: standinRequests.standinNickname,
      mmr: standinRequests.standinMmr, replacedMemberId: standinRequests.replacedMemberId, games: standinRequests.gameNumbers, avatarUrl: STEAM_PICTURE,
    }).from(standinRequests, eq(standinRequests.matchId, matchId), inArray(standinRequests.status, [...ACCEPTED]))
      .leftJoin(players, eq(players.steamId64, standinRequests.standinSteamId64))
      .orderBy(asc(standinRequests.createdAt), asc(standinRequests.id)),
    t.select({
      nickname: users.nickname, avatarUrl: users.avatarUrl, photoUrl: users.photoUrl,
      streamUrl: users.streamUrl, isMain: matchCasters.isMain,
    }).from(matchCasters, eq(matchCasters.matchId, matchId)).innerJoin(users, eq(users.id, matchCasters.userId))
      .orderBy(asc(matchCasters.addedAt), asc(matchCasters.userId)),
  ]);
  return buildMatchDetail({
    match,
    games: gameRows,
    performances: performanceRows.map(({ nickname, personaName, ...p }) => ({ ...p, profileName: nickname ?? personaName })),
    members: memberRows.map(({ leftAt, ...m }) => ({ ...m, left: leftAt !== null })),
    standins: standinRows,
    casters: casterRows.map((c) => ({ name: casterName(c), avatarUrl: c.avatarUrl ?? c.photoUrl, streamUrl: c.streamUrl, isMain: c.isMain })),
  });
}

/**
 * The public read of one match's window, built on the given `cachedQuery` so a test can run the
 * production wiring on a fake cache. A null is not stored: ids a crawler makes up never fill the
 * cache, and a draft is public as soon as it is published.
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
