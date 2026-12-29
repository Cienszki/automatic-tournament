/* eslint-disable boundaries/database-client-only-in-queries-and-commands -- a throw-away prototype keeps its few reads beside itself instead of adding queries to the features (WP-69) */
// The prototype's own reads (server only): the few things of a tournament the platform has no
// query for yet. Every statement goes through `scoped`, reads only, and selects no private column
// (no e-mail, no user id).

import 'server-only';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import {
  getDb, groups, groupTeams, matches, players, prizes, ruleParagraphs, ruleSections, scoped, stages, standinRequests, teamMembers, teams, tournaments,
} from '@/platform/db';
import type { Theme } from '@/platform/db/schema/json';
import type { Bundle, BundleMatch, BundleMember, BundleRuleSection, Edition } from './types';

const ms = (d: Date | null) => (d ? d.getTime() : null);

type HeroRow = { heroId: number; games: number; win: number };
const heroes = (list: HeroRow[] | undefined): [number, number, number][] => (list ?? []).slice(0, 5).map((h) => [h.heroId, h.games, h.win]);

export async function readStructure(tournamentId: string) {
  const t = scoped(getDb(), tournamentId);
  const stageRows = await t.select({
    id: stages.id, position: stages.position, kind: stages.kind, name: stages.name, ranking: stages.ranking, bestOf: stages.defaultBestOf,
    settings: stages.settings, rounds: sql<{ pairings: { matchId: string; stage?: 'A' | 'B' | 'F' | 'P'; slot?: string | null }[] }[] | null>`${stages.state}->'rounds'`,
    lanGroupA: sql<string[] | null>`${stages.state}->'lanQualifier'->'groupA'`,
  }).from(stages).orderBy(asc(stages.position));
  const groupRows = await t.select({
    id: groups.id, stageId: groups.stageId, name: groups.name, position: groups.position, tier: groups.tier, color: groups.color, settings: groups.settings,
  }).from(groups).orderBy(asc(groups.position));
  const groupTeamRows = await t.select({ groupId: groupTeams.groupId, teamId: groupTeams.teamId, seed: groupTeams.seed }).from(groupTeams);
  return {
    stages: stageRows.map(({ id, position, kind, name, ranking, bestOf, settings }) => ({ id, position, kind, name, ranking, bestOf, settings: settings as Record<string, unknown> })),
    groups: groupRows.map((g) => ({
      id: g.id, stageId: g.stageId, name: g.name, position: g.position, tier: g.tier, color: g.color,
      medalUrl: g.settings.medalUrl ?? null, highlights: g.settings.highlights ?? [],
    })),
    groupTeams: groupTeamRows,
    lanGroupA: stageRows.find((s) => s.lanGroupA)?.lanGroupA ?? [],
    pairings: stageRows.flatMap((s) => s.rounds ?? []).flatMap((r) => r.pairings),
  };
}

export async function readPeople(tournamentId: string): Promise<Pick<Bundle, 'teams' | 'members'>> {
  const t = scoped(getDb(), tournamentId);
  const teamRows = await t.select({
    id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl, motto: teams.motto, status: teams.status,
    captainDiscord: teams.captainDiscord, seedMmr: teams.seedMmr, registeredAt: teams.registeredAt,
  }).from(teams).orderBy(asc(teams.registeredAt), asc(teams.id));
  const memberRows = await t.select({
    id: teamMembers.id, teamId: teamMembers.teamId, steamId64: teamMembers.steamId64, kind: teamMembers.kind, position: teamMembers.position,
    nickname: teamMembers.nickname, mmr: teamMembers.mmr, leftAt: teamMembers.leftAt, topHeroes: players.topHeroes,
    avatarUrl: sql<string | null>`coalesce(${players.avatarMediumUrl}, ${players.avatarFullUrl}, ${players.avatarUrl})`,
  }).from(teamMembers).leftJoin(players, eq(players.steamId64, teamMembers.steamId64)).orderBy(asc(teamMembers.joinedAt), asc(teamMembers.id));
  return {
    teams: teamRows.map((x) => ({ ...x, name: x.name.trim(), registeredAt: x.registeredAt.getTime() })),
    members: memberRows.map(({ leftAt, topHeroes, ...m }): BundleMember => ({
      ...m, left: leftAt !== null, recentHeroes: heroes(topHeroes?.recent), allHeroes: heroes(topHeroes?.overall),
    })),
  };
}

export async function readMatches(tournamentId: string, pairings: { matchId: string; stage?: 'A' | 'B' | 'F' | 'P'; slot?: string | null }[]): Promise<BundleMatch[]> {
  const t = scoped(getDb(), tournamentId);
  const byMatch = new Map(pairings.map((p) => [p.matchId, p]));
  const rows = await t.select({
    id: matches.id, stageId: matches.stageId, groupId: matches.groupId, round: matches.round, matchday: matches.matchday, kind: matches.kind,
    replacesMatchId: matches.replacesMatchId, a: matches.teamAId, b: matches.teamBId, bestOf: matches.bestOf, status: matches.status,
    scheduledAt: matches.scheduledAt, deadlineAt: matches.deadlineAt, completedAt: matches.completedAt, scoreA: matches.scoreA, scoreB: matches.scoreB, winnerId: matches.winnerTeamId,
    forfeitTeamId: matches.forfeitTeamId, forfeitScope: matches.forfeitScope, bracketSide: matches.bracketSide, bracketPosition: matches.bracketPosition,
    code: matches.code, nw: matches.nextWinnerMatchId, nws: matches.nextWinnerSlot, nl: matches.nextLoserMatchId, nls: matches.nextLoserSlot,
  }).from(matches, ne(matches.status, 'void')).orderBy(asc(matches.scheduledAt), asc(matches.id));
  return rows.map(({ nw, nws, nl, nls, scheduledAt, deadlineAt, completedAt, ...m }) => {
    const pairing = byMatch.get(m.id);
    return {
      ...m, scheduledAt: ms(scheduledAt), deadlineAt: ms(deadlineAt), completedAt: ms(completedAt),
      nextWinner: nw && nws ? { matchId: nw, slot: nws } : null, nextLoser: nl && nls ? { matchId: nl, slot: nls } : null,
      lqStage: pairing?.stage ?? null, lqSlot: pairing?.slot ?? null,
    };
  });
}

export async function readContent(tournamentId: string): Promise<Pick<Bundle, 'rules' | 'prizes' | 'standins'>> {
  const t = scoped(getDb(), tournamentId);
  const sections = await t.select({ id: ruleSections.id, title: ruleSections.title }).from(ruleSections).orderBy(asc(ruleSections.position));
  const paragraphs = await t.select({ id: ruleParagraphs.id, sectionId: ruleParagraphs.sectionId, parentId: ruleParagraphs.parentId, body: ruleParagraphs.body, commentary: ruleParagraphs.commentary })
    .from(ruleParagraphs).orderBy(asc(ruleParagraphs.position));
  const prizeRows = await t.select({ id: prizes.id, category: prizes.category, description: prizes.description, details: prizes.details })
    .from(prizes, eq(prizes.visible, true)).orderBy(asc(prizes.position));
  const requests = await t.select({ matchId: standinRequests.matchId, teamId: standinRequests.teamId, nickname: standinRequests.standinNickname, replacedId: standinRequests.replacedMemberId, mmr: standinRequests.standinMmr, replacedMmr: standinRequests.replacedMmr,
    avatar: sql<string | null>`coalesce(${players.avatarMediumUrl}, ${players.avatarFullUrl}, ${players.avatarUrl})` })
    .from(standinRequests, inArray(standinRequests.status, ['approved', 'appeal_approved'])).leftJoin(players, eq(players.steamId64, standinRequests.standinSteamId64));
  const names = new Map((await t.select({ id: teamMembers.id, nickname: teamMembers.nickname }).from(teamMembers)).map((m) => [m.id, m.nickname]));
  return {
    rules: sections.map((s): BundleRuleSection => ({ ...s, paragraphs: paragraphs.filter((p) => p.sectionId === s.id).map(({ id, parentId, body, commentary }) => ({ id, parentId, body, commentary })) })),
    prizes: prizeRows,
    standins: requests.map(({ replacedId, ...r }) => ({ ...r, replaced: replacedId ? names.get(replacedId) ?? null : null })),
  };
}

/** The tournaments of the local database, newest first: the prototype's four editions. */
export async function readEditions(slugs: readonly string[]): Promise<Edition[]> {
  const db = getDb();
  const rows = await db.select({
    id: tournaments.id, slug: tournaments.slug, name: tournaments.name, startsAt: tournaments.startsAt, endsAt: tournaments.endsAt,
    theme: sql<Theme>`${tournaments.theme}`,
    teams: sql<number>`(select count(*)::int from app.teams x where x.tournament_id = app.tournaments.id)`,
    champion: sql<string | null>`(select w.name from app.matches m join app.teams w on w.tournament_id = m.tournament_id and w.id = m.winner_team_id
      where m.tournament_id = app.tournaments.id and m.bracket_side = 'final' and m.status = 'completed' order by m.round desc, m.scheduled_at desc limit 1)`,
  }).from(tournaments).where(and(inArray(tournaments.slug, [...slugs]), ne(tournaments.status, 'draft')));
  return rows.map((r): Edition => ({
    slug: r.slug, name: r.name, startsAt: ms(r.startsAt), endsAt: ms(r.endsAt), logoUrl: r.theme.logos.main ?? null, primary: r.theme.colors.primary,
    teams: r.teams, champion: r.champion?.trim() ?? null,
  })).sort((a, b) => (b.startsAt ?? 0) - (a.startsAt ?? 0));
}
