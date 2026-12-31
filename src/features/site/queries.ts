// The frame's reads (server only): who the visitor is in a tournament (their team and roles, never
// cached, never in a page's HTML), and the rows of the tournament's search index (cached).

import 'server-only';
import { and, asc, eq, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { can, loadRoles } from '@/platform/auth';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, groups, matches, rescheduleRequests, ruleSections, scoped, teamMembers, teams, tournaments, userLinks, type Db } from '@/platform/db';
import { playerSlugs, teamSlugs } from './domain/slugs';

/** The visitor's places in one tournament: what the rail and the account menu show only to them. */
export interface VisitorPlaces {
  /** The visitor's team: they captain it, or their linked Steam account is on its roster. */
  team: { id: string; name: string; /** Its name in addresses. */ slug: string; /** The team it plays next, by its name in addresses. */ rival: string | null; /** The visitor is its captain. */ captain: boolean; /** For the captain alone: who proposed a time for a match with them and waits for the answer (ids). */ asked: string[] } | null;
  /** A caster of the tournament: the rail's Kącik castera. */
  caster: boolean;
  /** The tournament's staff (its organization's owners and admins, its admins): the account's Panel organizatora. */
  staff: boolean;
  /** The linked Steam account, for the account menu's Steam link. */
  steamId: string | null;
}

/** Statements `readVisitorPlaces` runs at most: the captaincy and the Steam link, the roster, the roles (2), the teams' names, the next match, the proposed times. */
export const VISITOR_READS = 8;

/** Who a team plays next: in its live match, or the first one with a time. */
async function nextRival(db: Db, tournamentId: string, teamId: string): Promise<string | null> {
  const [m] = await scoped(db, tournamentId).select({ a: matches.teamAId, b: matches.teamBId })
    .from(matches, or(eq(matches.teamAId, teamId), eq(matches.teamBId, teamId)), inArray(matches.status, ['live', 'scheduled']), isNotNull(matches.teamAId), isNotNull(matches.teamBId), isNotNull(matches.scheduledAt))
    .orderBy(asc(matches.status), asc(matches.scheduledAt)).limit(1);
  return m ? (m.a === teamId ? m.b : m.a) : null;
}

/** The rivals whose proposed time waits for this team's answer, soonest first: only its captain is told. */
async function askedBy(db: Db, tournamentId: string, teamId: string): Promise<string[]> {
  const rows = await scoped(db, tournamentId).select({ team: rescheduleRequests.teamId })
    .from(rescheduleRequests, eq(rescheduleRequests.status, 'pending'), ne(rescheduleRequests.teamId, teamId))
    .innerJoin(matches, and(
      eq(matches.tournamentId, rescheduleRequests.tournamentId), eq(matches.id, rescheduleRequests.matchId), eq(matches.status, 'scheduled'),
      or(and(eq(matches.teamAId, teamId), eq(matches.teamBId, rescheduleRequests.teamId)), and(eq(matches.teamBId, teamId), eq(matches.teamAId, rescheduleRequests.teamId))),
    ))
    .orderBy(asc(rescheduleRequests.proposedAt));
  return rows.map((r) => r.team);
}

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
  const slugs = team ? teamSlugs(await t.select({ id: teams.id, name: teams.name, registeredAt: teams.registeredAt }).from(teams)) : null;
  const rival = team ? await nextRival(db, tournamentId, team.id) : null;
  const asked = captain ? await askedBy(db, tournamentId, captain.id) : [];
  return { team: team && { ...team, slug: slugs!.get(team.id)!, rival: (rival && slugs!.get(rival)) ?? null, captain: !!captain, asked }, caster: roles.roles.has('caster'), staff: can(roles.roles, 'tournament.edit'), steamId: steam?.id ?? null };
}

/**
 * The teams' names in addresses, by tournament, for the site map. One statement across tournaments on
 * purpose; it reads three narrow columns. A rejected sign-up has a page, but is not advertised.
 */
export async function listTeamSlugs(db: Db = getDb()): Promise<Map<string, string[]>> {
  const rows = await db
    .select({ tournament: tournaments.slug, id: teams.id, name: teams.name, registeredAt: teams.registeredAt, status: teams.status })
    .from(teams).innerJoin(tournaments, eq(tournaments.id, teams.tournamentId)).where(ne(tournaments.status, 'draft')).orderBy(asc(teams.name), asc(teams.id));
  const byTournament = new Map<string, typeof rows>();
  for (const row of rows) byTournament.set(row.tournament, [...(byTournament.get(row.tournament) ?? []), row]);
  return new Map([...byTournament].map(([slug, list]) => {
    const slugs = teamSlugs(list);
    return [slug, list.filter((x) => x.status !== 'rejected').map((x) => slugs.get(x.id)!)];
  }));
}

// -- The search index ---------------------------------------------------------------------------

export interface SearchRows {
  teams: { id: string; slug: string; name: string; tag: string | null; logoUrl: string | null }[];
  players: { teamId: string; slug: string; name: string }[];
  groups: { id: string; name: string; stageId: string }[];
  rules: { id: string; title: string }[];
}

/** Statements `readSearchRows` runs, whatever the size of the tournament. */
export const SEARCH_READS = 4;

export async function readSearchRows(db: Db, tournamentId: string): Promise<SearchRows> {
  const t = scoped(db, tournamentId);
  const [teamRows, memberRows, groupRows, ruleRows] = await Promise.all([
    t.select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl, status: teams.status, registeredAt: teams.registeredAt })
      .from(teams).orderBy(asc(teams.name)),
    t.select({
      id: teamMembers.id, teamId: teamMembers.teamId, nickname: teamMembers.nickname, steamId64: teamMembers.steamId64,
      joinedAt: teamMembers.joinedAt, leftAt: teamMembers.leftAt,
    }).from(teamMembers, ne(teamMembers.kind, 'coach')).orderBy(asc(teamMembers.nickname)),
    t.select({ id: groups.id, name: groups.name, stageId: groups.stageId }).from(groups).orderBy(asc(groups.position)),
    t.select({ id: ruleSections.id, title: ruleSections.title }).from(ruleSections).orderBy(asc(ruleSections.position)),
  ]);
  // An address is unique among every team and everyone who was in it, so those who are not listed count too.
  const slugs = teamSlugs(teamRows);
  const names = playerSlugs(memberRows);
  return {
    teams: teamRows.filter((x) => x.status !== 'rejected').map(({ id, name, tag, logoUrl }) => ({ id, slug: slugs.get(id)!, name, tag, logoUrl })),
    players: memberRows.filter((m) => m.leftAt === null).map((m) => ({ teamId: m.teamId, slug: names.get(m.id)!, name: m.nickname })),
    groups: groupRows, rules: ruleRows,
  };
}

/** A new team, player, group or rules section changes these rows; the matches come from the schedule. */
export const getSearchRows = cachedQuery(
  (tournamentId: string) => readSearchRows(getDb(), tournamentId),
  { name: 'site.searchRows', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'content') },
);
