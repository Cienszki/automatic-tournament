// A tournament's teams with everything Drużyny shows about them, put together once per page from the
// rows (queries.ts) and the season's statistics (the stats feature's model): who is who, their names in
// addresses, how far the tournament is. The team list, a team and a player are built from it
// (directory.ts, team-page.ts, player-page.ts). Pure.

import { playerSlugs, teamSlugs } from '@/features/site';
import type { Model } from '@/features/stats';
import type { TeamCrest } from '@/platform/db/schema/json';

export type TeamStatus = 'pending' | 'verified' | 'rejected' | 'warning' | 'banned' | 'eliminated';
export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';

/** Rows as the query reads them; times are ISO strings. */
export interface TeamRow {
  id: string; name: string; tag: string | null; motto: string | null; logoUrl: string | null; crest: TeamCrest | null;
  status: TeamStatus; captainDiscord: string | null; registeredAt: string;
}

export interface PubHero { heroId: number; games: number; win: number }

export interface MemberRow {
  id: string; teamId: string; steamId64: string | null; kind: 'player' | 'substitute' | 'coach'; position: Position | null;
  nickname: string; mmr: number | null; profileUrl: string | null; smurfAccounts: { steamId64?: string; profileUrl?: string }[];
  joinedAt: string; leftAt: string | null; avatarUrl: string | null; pubs: { overall: PubHero[]; recent: PubHero[] } | null;
}

export interface MatchRow {
  id: string; stageId: string; groupId: string | null; round: number; matchday: number | null; teamAId: string | null; teamBId: string | null;
  bestOf: number; status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void'; scheduledAt: string | null; completedAt: string | null;
  scoreA: number | null; scoreB: number | null; forfeitTeamId: string | null; bracketSide: string | null; nextWinnerMatchId: string | null;
}

export interface TeamsRows {
  teams: TeamRow[];
  members: MemberRow[];
  stages: { id: string; position: number; kind: 'round_robin' | 'swiss' | 'bracket'; status: 'planned' | 'active' | 'complete' }[];
  groups: { id: string; stageId: string; name: string }[];
  groupTeams: { groupId: string; teamId: string }[];
  matches: MatchRow[];
}

export interface SeasonInput {
  rows: TeamsRows;
  /** Null before the first counted game. */
  model: Model | null;
  format: 'league' | 'mmr-limited' | 'swiss';
  status: 'draft' | 'registration' | 'active' | 'completed' | 'archived';
  /** The tournament's teams may name a coach. */
  coaches: boolean;
}

export interface Season extends SeasonInput {
  teamById: ReadonlyMap<string, TeamRow>;
  slugOf: ReadonlyMap<string, string>;
  playerSlugOf: ReadonlyMap<string, string>;
  /** Everyone in a team now, coaches apart, in roster order (roles 1 to 5, then the substitutes). */
  rosters: ReadonlyMap<string, MemberRow[]>;
  /** Matches are paired: the sign-ups are over. */
  drawn: boolean;
  /** Everything is played. */
  over: boolean;
}

export const ROLES: readonly Position[] = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];
const roleRank = (m: MemberRow) => (m.position ? ROLES.indexOf(m.position) : ROLES.length);

function rostersOf(members: readonly MemberRow[]): Map<string, MemberRow[]> {
  const out = new Map<string, MemberRow[]>();
  for (const m of members) if (m.kind !== 'coach' && m.leftAt === null) out.set(m.teamId, [...(out.get(m.teamId) ?? []), m]);
  for (const list of out.values()) list.sort((a, b) => Number(a.kind === 'substitute') - Number(b.kind === 'substitute') || roleRank(a) - roleRank(b));
  return out;
}

export function teamsSeason(input: SeasonInput): Season {
  const { rows, model, status } = input;
  return {
    ...input,
    model: model && model.games.length > 0 ? model : null,
    teamById: new Map(rows.teams.map((t) => [t.id, t])),
    slugOf: teamSlugs(rows.teams),
    playerSlugOf: playerSlugs(rows.members.filter((m) => m.kind !== 'coach')),
    rosters: rostersOf(rows.members),
    drawn: rows.matches.length > 0,
    over: status === 'completed' || status === 'archived' || (rows.stages.length > 0 && rows.stages.every((s) => s.status === 'complete')),
  };
}

/** The team an address names: by its slug, or by its id (an old address). */
export function findTeam(season: Season, address: string): TeamRow | null {
  return season.rows.teams.find((t) => season.slugOf.get(t.id) === address) ?? season.teamById.get(address) ?? null;
}

/** The person of a team an address names: by their slug, or by an old id (the roster entry's or the Steam id). */
export function findPlayer(season: Season, teamId: string, address: string): MemberRow | null {
  const mine = season.rows.members.filter((m) => m.teamId === teamId && m.kind !== 'coach');
  // One who left and came back has two rows of one name: the one still on the roster counts.
  const pick = (is: (m: MemberRow) => boolean) => mine.find((m) => is(m) && m.leftAt === null) ?? mine.find(is) ?? null;
  return pick((m) => season.playerSlugOf.get(m.id) === address) ?? pick((m) => m.id === address || m.steamId64 === address);
}

// -- Numbers ---------------------------------------------------------------------------------------

export interface Standing { value: number; place: number; of: number }

const mean = (list: number[]): number | null => (list.length ? list.reduce((s, x) => s + x, 0) / list.length : null);

/** A player's average performance score, the formula of the rankings; null before a scored game. */
export function playerScore(season: Season, steamId64: string | null): number | null {
  const perfs = steamId64 ? season.model?.playerById.get(steamId64)?.perfs ?? [] : [];
  return mean(perfs.map((p) => p.score).filter(Number.isFinite));
}

/** The average score of everyone who played for the team, per game ("Punkty fantasy" of the live header). */
export function teamScore(season: Season, teamId: string): number | null {
  const games = season.model?.teamById.get(teamId)?.games ?? [];
  return mean(games.flatMap((g) => g.perfs.filter((p) => p.tid === teamId).map((p) => p.score)).filter(Number.isFinite));
}

/** The roster's MMR as it was given at sign-up, added up; 0 where the tournament does not ask for it. */
export function teamMmr(season: Season, teamId: string): { total: number; average: number } {
  const known = (season.rosters.get(teamId) ?? []).flatMap((m) => (m.mmr && m.mmr > 0 ? [m.mmr] : []));
  const total = known.reduce((s, x) => s + x, 0);
  return { total, average: known.length ? Math.round(total / known.length) : 0 };
}

/** A value's place among all, the highest first; null when it is missing. */
export function standingAmong(value: number | null, all: readonly (number | null)[]): Standing | null {
  if (value === null) return null;
  const known = all.filter((x): x is number => x !== null);
  return { value, place: 1 + known.filter((x) => x > value).length, of: known.length };
}
