// What Przygotowanie do meczu knows before anything is computed: the season's teams with their rosters,
// and the matches still to come with their stand-ins, as the live tool's context route gave them. Built
// from rows that other pages read too, so a match or a name is the same everywhere. Pure; plain JSON.

import type { DateContext } from '@/platform/format';

/** The positions as the statistics and the draft engine name them. */
export type PrepRole = 'Carry' | 'Mid' | 'Offlane' | 'Soft Support' | 'Hard Support';

export interface PrepPlayer { sid64: string; sid32: string; name: string; role: PrepRole | null; avatar: string | null }

/** Somebody who stood in for a team before, and in how many matches. */
export interface PastStandin { sid32: string; name: string; matches: number }

export interface PrepTeam {
  id: string;
  /** Its name in addresses. */
  slug: string;
  name: string;
  tag: string | null;
  logo: string | null;
  color: string;
  /** Its Elo now, whole; the starting 1500 before its first game. */
  elo: number;
  players: PrepPlayer[];
  pastStandins: PastStandin[];
}

export interface PrepStandin {
  teamId: string;
  /** The Steam id of the player they come in for. */
  replaces: string;
  sid32: string;
  name: string;
  status: 'approved' | 'pending';
  /** The games of the series they play; none: the whole series. */
  games: number[];
}

export interface PrepMatch { id: string; a: string; b: string; bestOf: number; /** Its time in words; null while there is none. */ when: string | null; standins: PrepStandin[] }

export interface PrepContext { /** How the tournament writes its dates. */ dates: DateContext; teams: PrepTeam[]; /** The nearest first. */ matches: PrepMatch[] }

const STEAM64 = 76561197960265728n;
export const toAccount = (sid64: string): string => String(BigInt(sid64) - STEAM64);
export const toSteam64 = (sid32: string): string => String(BigInt(sid32) + STEAM64);

const ROLE: Record<string, PrepRole> = { carry: 'Carry', mid: 'Mid', offlane: 'Offlane', soft_support: 'Soft Support', hard_support: 'Hard Support' };

export interface StandinRow {
  matchId: string; teamId: string; steamId64: string | null; profileUrl: string | null; name: string;
  replaces: string | null; games: number[]; status: 'approved' | 'pending';
}

export interface PrepInput {
  dates: DateContext;
  /** In the order Drużyny lists them. */
  teams: readonly Omit<PrepTeam, 'players' | 'pastStandins'>[];
  members: readonly { teamId: string; steamId64: string | null; nickname: string; position: string | null; kind: string; leftAt: string | null; avatarUrl: string | null }[];
  /** Every match with both teams known; `at` for the order, `when` in words. */
  matches: readonly { id: string; a: string; b: string; bestOf: number; at: number | null; deadline: number | null; when: string | null; done: boolean; ended: number }[];
  standins: readonly StandinRow[];
}

/** The account a stand-in was reported with: the Steam id, or the one their profile's address holds. */
function accountOf(s: StandinRow): string | null {
  const id = s.steamId64 ?? /\/profiles\/(\d{17})/.exec(s.profileUrl ?? '')?.[1];
  return id ? toAccount(id) : null;
}

/** Who stood in for the team in any match, played or not, the most often first; nobody from its roster. */
function pastOf(teamId: string, roster: ReadonlySet<string>, input: PrepInput): PastStandin[] {
  const ended = new Map(input.matches.map((m) => [m.id, m.ended]));
  const known = new Map<string, PastStandin & { last: number }>();
  for (const s of input.standins) {
    const account = accountOf(s);
    if (s.teamId !== teamId || s.status !== 'approved' || !account || roster.has(account)) continue;
    const before = known.get(account);
    known.set(account, { sid32: account, name: s.name, matches: (before?.matches ?? 0) + 1, last: Math.max(before?.last ?? 0, ended.get(s.matchId) ?? 0) });
  }
  return [...known.values()].sort((x, y) => y.matches - x.matches || y.last - x.last).map(({ sid32, name, matches }) => ({ sid32, name, matches }));
}

export function prepContext(input: PrepInput): PrepContext {
  const standinsOf = (matchId: string) => input.standins.flatMap((s): PrepStandin[] => {
    const account = accountOf(s);
    return s.matchId === matchId && account && s.replaces ? [{ teamId: s.teamId, replaces: s.replaces, sid32: account, name: s.name, status: s.status, games: s.games }] : [];
  });
  const teams = input.teams.map((team): PrepTeam => {
    const players = input.members.filter((m) => m.teamId === team.id && m.kind !== 'coach' && m.leftAt === null && m.steamId64).map((m): PrepPlayer => ({
      sid64: m.steamId64!, sid32: toAccount(m.steamId64!), name: m.nickname, role: (m.position && ROLE[m.position]) || null, avatar: m.avatarUrl,
    }));
    return { ...team, players, pastStandins: pastOf(team.id, new Set(players.map((p) => p.sid32)), input) };
  }).filter((team) => team.players.length > 0);
  const known = new Set(teams.map((x) => x.id));
  const sooner = (m: PrepInput['matches'][number]) => m.at ?? m.deadline ?? Infinity;
  return {
    dates: input.dates, teams,
    matches: input.matches.filter((m) => !m.done && known.has(m.a) && known.has(m.b))
      .sort((x, y) => { const [a, b] = [sooner(x), sooner(y)]; return a === b ? 0 : a - b; })
      .map((m) => ({ id: m.id, a: m.a, b: m.b, bestOf: m.bestOf, when: m.when, standins: standinsOf(m.id) })),
  };
}
