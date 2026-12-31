// Reads of match preparation (server only): the stand-ins of a tournament's matches. Everything else it
// needs, other pages read already (the teams, the schedule, the season's statistics).

import 'server-only';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import { getDb, scoped, standinRequests, teamMembers, type Db } from '@/platform/db';
import type { StandinRow } from './domain/context';

/** Statements `readStandins` runs. */
export const STANDIN_READS = 1;

const ACCEPTED = ['approved', 'appeal_approved'] as const;
const WAITING = ['pending', 'appeal_pending'] as const;

/** Accepted stand-ins and those who wait for the organizer. Why one was refused, and who asked, stay out. */
export async function readStandins(db: Db, tournamentId: string): Promise<StandinRow[]> {
  const rows = await scoped(db, tournamentId).select({
    matchId: standinRequests.matchId, teamId: standinRequests.teamId, steamId64: standinRequests.standinSteamId64, profileUrl: standinRequests.standinProfileUrl,
    name: standinRequests.standinNickname, replaces: teamMembers.steamId64, games: standinRequests.gameNumbers, status: standinRequests.status,
  }).from(standinRequests, inArray(standinRequests.status, [...ACCEPTED, ...WAITING]))
    .leftJoin(teamMembers, and(eq(teamMembers.tournamentId, standinRequests.tournamentId), eq(teamMembers.id, standinRequests.replacedMemberId)))
    .orderBy(asc(standinRequests.createdAt), asc(standinRequests.id));
  return rows.map((r) => ({ ...r, status: (ACCEPTED as readonly string[]).includes(r.status) ? 'approved' as const : 'pending' as const }));
}

export const getStandins = cachedQuery(
  (tournamentId: string) => readStandins(getDb(), tournamentId),
  { name: 'draftPrep.standins', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'matches') },
);
