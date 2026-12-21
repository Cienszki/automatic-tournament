// The frame's reads (server only): who the visitor is in a tournament (their team and roles, never
// cached, never in a page's HTML), and the rows of the tournament's search index (cached).

import 'server-only';
import { and, asc, eq, isNull, ne } from 'drizzle-orm';
import { can, loadRoles } from '@/platform/auth';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, groups, matches, ruleSections, scoped, stages, teamMembers, teams, userLinks, type Db } from '@/platform/db';

/** The visitor's places in one tournament: what the rail and the account menu show only to them. */
export interface VisitorPlaces {
  /** The visitor's team: they captain it, or their linked Steam account is on its roster. */
  team: { id: string; name: string } | null;
  /** A caster of the tournament: the rail's Kącik castera. */
  caster: boolean;
  /** The tournament's staff (its organization's owners and admins, its admins): the account's Panel organizatora. */
  staff: boolean;
  /** The linked Steam account, for the account menu's Steam link. */
  steamId: string | null;
}

/** Statements `readVisitorPlaces` runs at most: the captaincy and the Steam link, the roster, the roles (2). */
export const VISITOR_READS = 5;

export async function readVisitorPlaces(db: Db, tournamentId: string, userId: string): Promise<VisitorPlaces> {
  const t = scoped(db, tournamentId);
  const [[captain], [steam], roles] = await Promise.all([
    t.select({ id: teams.id, name: teams.name }).from(teams, eq(teams.captainUserId, userId)).orderBy(asc(teams.id)).limit(1),
    db.select({ id: userLinks.externalId }).from(userLinks).where(and(eq(userLinks.userId, userId), eq(userLinks.provider, 'steam'))).limit(1),
    loadRoles(db, { kind: 'user', userId }, { kind: 'tournament', tournamentId }),
  ]);
  let team = captain ?? null;
  if (!team && steam) {
    const [member] = await t.select({ id: teams.id, name: teams.name }).from(teamMembers, eq(teamMembers.steamId64, steam.id), isNull(teamMembers.leftAt), ne(teamMembers.kind, 'coach'))
      .innerJoin(teams, and(eq(teams.tournamentId, teamMembers.tournamentId), eq(teams.id, teamMembers.teamId))).limit(1);
    team = member ?? null;
  }
  return { team, caster: roles.roles.has('caster'), staff: can(roles.roles, 'tournament.edit'), steamId: steam?.id ?? null };
}

// -- The search index ---------------------------------------------------------------------------

export interface SearchRows {
  teams: { id: string; name: string; tag: string | null; logoUrl: string | null }[];
  players: { teamId: string; name: string }[];
  matches: {
    id: string; stageKind: 'round_robin' | 'swiss' | 'bracket'; round: number; matchday: number | null; teamAId: string | null; teamBId: string | null;
    status: string; scoreA: number | null; scoreB: number | null; scheduledAt: string | null;
  }[];
  groups: { id: string; name: string; stageId: string }[];
  rules: { id: string; title: string }[];
}

/** Statements `readSearchRows` runs, whatever the size of the tournament. */
export const SEARCH_READS = 5;

export async function readSearchRows(db: Db, tournamentId: string): Promise<SearchRows> {
  const t = scoped(db, tournamentId);
  const [teamRows, memberRows, matchRows, groupRows, ruleRows] = await Promise.all([
    t.select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl }).from(teams, ne(teams.status, 'rejected')).orderBy(asc(teams.name)),
    t.select({ teamId: teamMembers.teamId, name: teamMembers.nickname }).from(teamMembers, isNull(teamMembers.leftAt), ne(teamMembers.kind, 'coach'))
      .orderBy(asc(teamMembers.nickname)),
    t.select({
      id: matches.id, stageKind: stages.kind, round: matches.round, matchday: matches.matchday, teamAId: matches.teamAId, teamBId: matches.teamBId,
      status: matches.status, scoreA: matches.scoreA, scoreB: matches.scoreB, scheduledAt: matches.scheduledAt,
    }).from(matches).innerJoin(stages, and(eq(stages.tournamentId, matches.tournamentId), eq(stages.id, matches.stageId)))
      .orderBy(asc(matches.scheduledAt), asc(matches.id)),
    t.select({ id: groups.id, name: groups.name, stageId: groups.stageId }).from(groups).orderBy(asc(groups.position)),
    t.select({ id: ruleSections.id, title: ruleSections.title }).from(ruleSections).orderBy(asc(ruleSections.position)),
  ]);
  return {
    teams: teamRows, players: memberRows, groups: groupRows, rules: ruleRows,
    matches: matchRows.map((m) => ({ ...m, scheduledAt: m.scheduledAt ? m.scheduledAt.toISOString() : null })),
  };
}

/** A new team, player, match, group or rules section changes the index. */
export const getSearchRows = cachedQuery(
  (tournamentId: string) => readSearchRows(getDb(), tournamentId),
  { name: 'site.searchRows', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'matches', 'content') },
);
