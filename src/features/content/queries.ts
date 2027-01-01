// Reads of the content feature (server only). The functions that take the database handle run on
// PGlite in tests; pages call the cached ones.

import 'server-only';
import { and, asc, count, eq, isNull, ne, sql } from 'drizzle-orm';
import { playerSlugs, teamSlugs } from '@/features/site';
import { deriveModel, standingsPerGroup, type StatsDataset } from '@/features/stats';
import { cachedQuery, tournamentTags } from '@/platform/cache';
import {
  getDb, groups, groupTeams, matches, players, prizes, ruleParagraphs, ruleSections, scoped, stages, teamMembers, teams, tournaments, type Db,
} from '@/platform/db';
import type { Contest } from './domain/contest';
import { placesOfTeams } from './domain/placings';
import { buildRace, needsStatistics, personKey, prizesPlace, type PrizeRow, type PrizesPlace, type PrizeTeam, type RaceLine } from './domain/race';
import { buildRulebook, type RulebookSection } from './domain/rulebook';

/** Statements of each read, whatever the size of the tournament. */
export const RULEBOOK_READS = 2;
export const PRIZE_READS = 1;
export const CONTEST_READS = 7;

export async function listRules(db: Db, tournamentId: string): Promise<RulebookSection[]> {
  const t = scoped(db, tournamentId);
  const [sections, paragraphs] = await Promise.all([
    t.select({ id: ruleSections.id, title: ruleSections.title, position: ruleSections.position }).from(ruleSections).orderBy(asc(ruleSections.position), asc(ruleSections.id)),
    t.select({
      id: ruleParagraphs.id, sectionId: ruleParagraphs.sectionId, parentId: ruleParagraphs.parentId, position: ruleParagraphs.position,
      body: ruleParagraphs.body, commentary: ruleParagraphs.commentary,
    }).from(ruleParagraphs).orderBy(asc(ruleParagraphs.position), asc(ruleParagraphs.id)),
  ]);
  return buildRulebook(sections.map((s) => ({ ...s, paragraphs: paragraphs.filter((p) => p.sectionId === s.id) })));
}

/** The rulebook, its sections and rules numbered; empty when the tournament has none. */
export const getRulebook = cachedQuery(
  (tournamentId: string) => listRules(getDb(), tournamentId),
  { name: 'content.rulebook', tags: (tournamentId) => tournamentTags(tournamentId, 'content') },
);

/** The prizes the organizer shows, in their order. */
export async function listPrizes(db: Db, tournamentId: string): Promise<PrizeRow[]> {
  const rows = await scoped(db, tournamentId).select({
    id: prizes.id, category: prizes.category, description: prizes.description, details: prizes.details, rule: prizes.rule,
    quantity: prizes.quantity, amount: prizes.amount, currency: prizes.currency, imageUrl: prizes.imageUrl,
    winnerTeamId: prizes.winnerTeamId, winnerName: prizes.winnerName, winnerSteamId: prizes.winnerSteamId64,
    playerName: sql<string | null>`coalesce(${teamMembers.nickname}, ${players.nickname}, ${players.personaName})`,
    playerTeamId: teamMembers.teamId,
    playerAvatar: sql<string | null>`coalesce(${players.avatarMediumUrl}, ${players.avatarFullUrl}, ${players.avatarUrl})`,
  }).from(prizes, eq(prizes.visible, true))
    .leftJoin(players, eq(players.steamId64, prizes.winnerSteamId64))
    .leftJoin(teamMembers, and(eq(teamMembers.tournamentId, prizes.tournamentId), eq(teamMembers.steamId64, prizes.winnerSteamId64), isNull(teamMembers.leftAt)))
    .orderBy(asc(prizes.position), asc(prizes.id));
  return rows.map(({ winnerSteamId, playerName, playerTeamId, playerAvatar, ...row }) => ({
    ...row,
    winnerPlayer: winnerSteamId ? { id: winnerSteamId, name: playerName, teamId: playerTeamId, avatarUrl: playerAvatar } : null,
  }));
}

const getPrizes = cachedQuery(
  (tournamentId: string) => listPrizes(getDb(), tournamentId),
  { name: 'content.prizes', tags: (tournamentId) => tournamentTags(tournamentId, 'content', 'teams') },
);

/** Where a tournament shows its prizes; null while its organizer has them switched off. */
export const getPrizesPlace = async ({ id, features }: { id: string; features: { prizes: { enabled: boolean } } }): Promise<PrizesPlace | null> =>
  (features.prizes.enabled ? prizesPlace((await getPrizes(id)).length) : null);

/** The tournaments whose few prizes stand on Start, by their names in addresses, for the site map. One statement across tournaments on purpose. */
export async function listPrizesOnStart(db: Db = getDb()): Promise<Set<string>> {
  const rows = await db.select({ slug: tournaments.slug, n: count() }).from(prizes).innerJoin(tournaments, eq(tournaments.id, prizes.tournamentId))
    .where(and(eq(prizes.visible, true), ne(tournaments.status, 'draft'))).groupBy(tournaments.slug);
  return new Set(rows.filter(({ n }) => prizesPlace(n) === 'start').map(({ slug }) => slug));
}

export interface ContestView { contest: Contest; teams: PrizeTeam[]; players: Record<string, string>; outOfPlay: string[]; thrownOut: string[] }

const THROWN_OUT: readonly string[] = ['rejected', 'banned'];
const OUT_OF_PLAY: readonly string[] = [...THROWN_OUT, 'eliminated'];

/** The competition as the prizes read it: what is played, by whom, and the tables of the formats feature. */
export async function loadContest(db: Db, tournamentId: string): Promise<ContestView> {
  const t = scoped(db, tournamentId);
  const [[tournament], stageRows, groupRows, groupTeamRows, teamRows, memberRows, matchRows] = await Promise.all([
    db.select({ status: tournaments.status }).from(tournaments).where(eq(tournaments.id, tournamentId)),
    t.select({ id: stages.id, position: stages.position, kind: stages.kind, status: stages.status, ranking: stages.ranking, state: stages.state }).from(stages),
    t.select({ id: groups.id, stageId: groups.stageId, name: groups.name, position: groups.position, tier: groups.tier }).from(groups),
    t.select({ groupId: groupTeams.groupId, teamId: groupTeams.teamId, seed: groupTeams.seed }).from(groupTeams),
    t.select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl, status: teams.status, registeredAt: teams.registeredAt }).from(teams).orderBy(asc(teams.name), asc(teams.id)),
    // Those who left too: their names in addresses stay theirs.
    t.select({
      id: teamMembers.id, teamId: teamMembers.teamId, kind: teamMembers.kind, steamId64: teamMembers.steamId64, nickname: teamMembers.nickname,
      joinedAt: teamMembers.joinedAt, leftAt: teamMembers.leftAt, mmr: teamMembers.mmr,
    }).from(teamMembers),
    t.select({
      id: matches.id, stageId: matches.stageId, groupId: matches.groupId, round: matches.round, kind: matches.kind, replacesMatchId: matches.replacesMatchId,
      teamAId: matches.teamAId, teamBId: matches.teamBId, status: matches.status, scoreA: matches.scoreA, scoreB: matches.scoreB,
      winnerTeamId: matches.winnerTeamId, bracketSide: matches.bracketSide, code: matches.code,
      nextWinnerMatchId: matches.nextWinnerMatchId, nextLoserMatchId: matches.nextLoserMatchId,
    }).from(matches).orderBy(asc(matches.round), asc(matches.bracketPosition), asc(matches.id)),
  ]);
  const tables = standingsPerGroup({ stages: stageRows, groups: groupRows, groupTeams: groupTeamRows, teams: teamRows, members: memberRows, matches: matchRows });
  const [slugs, people] = [teamSlugs(teamRows), playerSlugs(memberRows.filter((m) => m.kind !== 'coach'))];
  return {
    contest: {
      finished: tournament?.status === 'completed' || tournament?.status === 'archived',
      stages: stageRows.map(({ id, position, kind, status, state }) => {
        const lan = state.lanQualifier;
        return { id, position, kind, status, lan: lan ? { groupA: lan.groupA, advanced: lan.advanced ?? null } : null };
      }),
      groups: groupRows.map(({ id, stageId, position, tier }) => ({ id, stageId, position, tier, teamIds: groupTeamRows.filter((g) => g.groupId === id).map((g) => g.teamId) })),
      matches: matchRows,
      tables,
    },
    teams: teamRows.map(({ id, name, tag, logoUrl }) => ({ id, slug: slugs.get(id)!, name, tag, logoUrl })),
    players: Object.fromEntries(memberRows.flatMap((m) => (m.kind === 'coach' || m.leftAt || !m.steamId64 ? [] : [[personKey(m.teamId, m.steamId64), people.get(m.id)!]]))),
    outOfPlay: teamRows.filter((x) => OUT_OF_PLAY.includes(x.status)).map((x) => x.id),
    thrownOut: teamRows.filter((x) => THROWN_OUT.includes(x.status)).map((x) => x.id),
  };
}

/** A result, a renamed team and a settled stage all move the race; stages are `core` data, which invalidates the whole tournament. */
const getContest = cachedQuery(
  (tournamentId: string) => loadContest(getDb(), tournamentId),
  { name: 'content.contest', tags: (tournamentId) => tournamentTags(tournamentId, 'teams', 'matches', 'standings', 'bracket') },
);

/** The place each team finished on, for the teams whose tournament is over. */
export const getTeamPlaces = async (tournamentId: string) => placesOfTeams((await getContest(tournamentId)).contest);

/** Everything the race is built from, the season's dataset included when a prize is decided by it. */
export function raceOf(rows: PrizeRow[], view: ContestView, dataset: StatsDataset | null): RaceLine[] {
  return buildRace(rows, {
    contest: view.contest, teams: new Map(view.teams.map((t) => [t.id, t])), players: view.players,
    outOfPlay: new Set(view.outOfPlay), thrownOut: new Set(view.thrownOut),
    model: dataset?.perfs.length ? deriveModel(dataset) : null,
  });
}

/**
 * The race for the prizes; empty when the organizer has listed none. `readDataset` is the stats
 * feature's cached read (the page passes it), asked only when a prize is decided by the statistics.
 */
export async function getPrizeRace(tournamentId: string, readDataset: (tournamentId: string) => Promise<StatsDataset | null>): Promise<RaceLine[]> {
  const rows = await getPrizes(tournamentId);
  if (!rows.length) return [];
  const [view, dataset] = await Promise.all([getContest(tournamentId), needsStatistics(rows) ? readDataset(tournamentId) : null]);
  return raceOf(rows, view, dataset);
}
