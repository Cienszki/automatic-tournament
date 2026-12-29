// What the match window shows beyond the match's own row: its games with their players, the line-ups,
// stand-ins, draft penalties and casters. Built from rows by a pure function. Names are data; every
// other word is the window's.

import { playerSlugs } from '@/features/site';
import { webAddress } from '@/platform/text';

export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';

/** One player in one game. */
export interface PlayerLine {
  steamId64: string;
  /** The player's name in addresses; null for one without a page: a stand-in, a guest, one who left the team. */
  slug: string | null;
  /** Null when no roster, stand-in request or player profile names this account. */
  nickname: string | null;
  /** `guest`: neither on the roster nor a stand-in of this match. */
  role: 'registered' | 'standin' | 'guest';
  /** The player a stand-in plays for, when the request names one. */
  replaces: string | null;
  /** On the roster; a stand-in's is that of the player they replace. */
  position: Position | null;
  heroId: number | null;
  kills: number;
  deaths: number;
  assists: number;
  lastHits: number;
  heroDamage: number;
  /** Dota's own name for it; it counts every building, barracks and the Ancient too. */
  towerDamage: number;
  netWorth: number;
}

export interface GameSide { radiant: boolean; /** The side that picked first; false too for a game without a recorded draft. */ firstPick: boolean; kills: number; bans: number[]; players: PlayerLine[] }
export interface GameDetail {
  id: string;
  number: number;
  dotaMatchId: number | null;
  forfeit: boolean;
  durationSeconds: number | null;
  winnerTeamId: string | null;
  a: GameSide;
  b: GameSide;
}

export interface RosterStandin { steamId64: string | null; nickname: string; avatarUrl: string | null; mmr: number | null; /** None: the whole series. */ games: number[] }
export interface RosterPlayer {
  steamId64: string | null;
  /** The player's name in addresses. */
  slug: string;
  nickname: string;
  avatarUrl: string | null;
  position: Position | null;
  mmr: number | null;
  substitute: boolean;
  standins: RosterStandin[];
}
export interface StandinLine { teamId: string; nickname: string; replaces: string | null; games: number[] }
export interface PenaltyLine { teamId: string; level: 1 | 2 | 3; games: number[]; reason: string | null }
/** `name` null: the caster has set no nickname. */
export interface CasterLine { name: string | null; avatarUrl: string | null; streamUrl: string | null; main: boolean }

export interface MatchDetail {
  id: string;
  /** The games on record, forfeited ones included; those of a live match that are over. */
  games: GameDetail[];
  /** The rosters as they are now, by team: the match's teams, and the teams of the matches they come from. */
  rosters: Record<string, RosterPlayer[]>;
  standins: StandinLine[];
  penalties: PenaltyLine[];
  /** Main caster first. */
  casters: CasterLine[];
}

export interface DetailRows {
  match: {
    id: string; teamAId: string | null; teamBId: string | null; status: string;
    draftPenalties: readonly { teamId: string; level: 1 | 2 | 3; games: number[]; reason?: string }[];
  };
  games: readonly {
    id: string; number: number; dotaMatchId: number | null; radiantTeamId: string | null; direTeamId: string | null;
    radiantWin: boolean | null; isForfeit: boolean; forfeitTeamId: string | null; durationSeconds: number | null;
    picksBans: readonly { heroId: number; isPick: boolean; order: number; team: 0 | 1 }[];
  }[];
  performances: readonly {
    gameId: string; steamId64: string; teamId: string | null; heroId: number | null; kills: number; deaths: number; assists: number;
    lastHits: number; heroDamage: number; towerDamage: number; netWorth: number; profileName: string | null;
  }[];
  /** Roster entries of the teams, those who left included: they may have played. */
  members: readonly {
    id: string; teamId: string; steamId64: string | null; nickname: string; kind: 'player' | 'substitute' | 'coach'; position: Position | null;
    mmr: number | null; joinedAt: Date | string; left: boolean; avatarUrl: string | null;
  }[];
  /** Approved requests, in the order they were made. */
  standins: readonly {
    teamId: string; steamId64: string | null; nickname: string; mmr: number | null; replacedMemberId: string | null; games: number[]; avatarUrl: string | null;
  }[];
  /** In the order they took the match. */
  casters: readonly { name: string | null; avatarUrl: string | null; streamUrl: string | null; isMain: boolean }[];
}

const PLAYERS_PER_SIDE = 5;
export const POSITIONS: readonly Position[] = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];
const order = (p: Position | null) => (p ? POSITIONS.indexOf(p) : 9);
/** An MMR of 0 stands for "not given" here, as on the old page. */
const shownMmr = (mmr: number | null) => (mmr && mmr > 0 ? mmr : null);

type Who = Pick<PlayerLine, 'slug' | 'nickname' | 'role' | 'replaces' | 'position'>;

/** Every member's name in addresses, by the same rule and from the same entries as the team's page. */
const slugsOf = (rows: DetailRows) => playerSlugs(rows.members.filter((m) => m.kind !== 'coach'));

/** Who each account is in this match: a stand-in of it, else on one of the rosters (the current entry first). */
function people(rows: DetailRows): Map<string, Who> {
  const members = new Map(rows.members.map((m) => [m.id, m]));
  const slugs = slugsOf(rows);
  const own = new Set([rows.match.teamAId, rows.match.teamBId]);
  const who = new Map<string, Who>();
  const players = rows.members.filter((m) => m.kind !== 'coach' && own.has(m.teamId));
  for (const m of [...players].sort((a, b) => Number(b.left) - Number(a.left))) {
    if (m.steamId64) who.set(m.steamId64, { slug: m.left ? null : slugs.get(m.id)!, nickname: m.nickname, role: 'registered', replaces: null, position: m.position });
  }
  for (const s of rows.standins) {
    const replaced = members.get(s.replacedMemberId ?? '');
    if (s.steamId64) who.set(s.steamId64, { slug: null, nickname: s.nickname, role: 'standin', replaces: replaced?.nickname ?? null, position: replaced?.position ?? null });
  }
  return who;
}

function winnerOf(game: DetailRows['games'][number], match: DetailRows['match']): string | null {
  if (game.forfeitTeamId) return game.forfeitTeamId === match.teamAId ? match.teamBId : match.teamAId;
  if (game.radiantWin === null) return null;
  return game.radiantWin ? game.radiantTeamId : game.direTeamId;
}

/** Five players in the order of their roles, so a player is read across the games. */
function gameSide(rows: DetailRows, who: Map<string, Who>, game: DetailRows['games'][number], teamId: string | null): GameSide {
  const radiant = teamId !== null && game.radiantTeamId === teamId;
  if (game.isForfeit) return { radiant, firstPick: false, kills: 0, bans: [], players: [] };
  const mine = rows.performances.filter((p) => p.gameId === game.id && p.teamId !== null && p.teamId === teamId)
    .sort((x, y) => y.kills + y.assists - (x.kills + x.assists) || x.deaths - y.deaths || (x.steamId64 < y.steamId64 ? -1 : 1))
    .slice(0, PLAYERS_PER_SIDE);
  const players = mine.map((p): PlayerLine => ({
    steamId64: p.steamId64,
    ...(who.get(p.steamId64) ?? { slug: null, nickname: p.profileName, role: 'guest' as const, replaces: null, position: null }),
    heroId: p.heroId, kills: p.kills, deaths: p.deaths, assists: p.assists,
    lastHits: p.lastHits, heroDamage: p.heroDamage, towerDamage: p.towerDamage, netWorth: p.netWorth,
  })).sort((x, y) => order(x.position) - order(y.position));
  const first = game.picksBans.filter((p) => p.isPick).sort((x, y) => x.order - y.order)[0];
  const picked = new Set(rows.performances.filter((p) => p.gameId === game.id).map((p) => p.heroId));
  const bans = [...game.picksBans].sort((x, y) => x.order - y.order)
    .filter((b) => !b.isPick && b.team === (radiant ? 0 : 1) && b.heroId > 0 && !picked.has(b.heroId)).map((b) => b.heroId);
  return { radiant, firstPick: !!first && first.team === (radiant ? 0 : 1), kills: players.reduce((n, p) => n + p.kills, 0), bans, players };
}

function gameDetails(rows: DetailRows): GameDetail[] {
  const who = people(rows);
  return [...rows.games].sort((x, y) => x.number - y.number).map((g) => ({
    id: g.id, number: g.number, dotaMatchId: g.dotaMatchId, forfeit: g.isForfeit, durationSeconds: g.durationSeconds,
    winnerTeamId: winnerOf(g, rows.match), a: gameSide(rows, who, g, rows.match.teamAId), b: gameSide(rows, who, g, rows.match.teamBId),
  }));
}

function roster(rows: DetailRows, teamId: string): RosterPlayer[] {
  const slugs = slugsOf(rows);
  return rows.members
    .filter((m) => m.teamId === teamId && !m.left && m.kind !== 'coach')
    .sort((x, y) => Number(x.kind === 'substitute') - Number(y.kind === 'substitute') || order(x.position) - order(y.position))
    .map((m) => ({
      steamId64: m.steamId64, slug: slugs.get(m.id)!, nickname: m.nickname, avatarUrl: webAddress(m.avatarUrl), position: m.position, mmr: shownMmr(m.mmr), substitute: m.kind === 'substitute',
      standins: rows.standins
        .filter((s) => s.teamId === teamId && s.replacedMemberId === m.id)
        .map((s) => ({ steamId64: s.steamId64, nickname: s.nickname, avatarUrl: webAddress(s.avatarUrl), mmr: shownMmr(s.mmr), games: [...s.games].sort((x, y) => x - y) }))
        .sort((x, y) => (x.games[0] ?? 0) - (y.games[0] ?? 0)),
    }));
}

/** The main caster first; with none marked, whoever took the match first. */
function casters(rows: DetailRows): CasterLine[] {
  const main = rows.casters.find((c) => c.isMain) ?? rows.casters[0];
  const line = (c: DetailRows['casters'][number]) => ({ name: c.name, avatarUrl: webAddress(c.avatarUrl), streamUrl: webAddress(c.streamUrl), main: c === main });
  return main ? [line(main), ...rows.casters.filter((c) => c !== main).map(line)] : [];
}

/** A stand-in requested twice for the same player is one line: the games of both, or the whole series. */
function standinLines(rows: DetailRows): StandinLine[] {
  const memberName = new Map(rows.members.map((m) => [m.id, m.nickname]));
  const lines = new Map<string, StandinLine>();
  for (const s of rows.standins) {
    const key = [s.teamId, s.steamId64 ?? s.nickname, s.replacedMemberId].join('/');
    const seen = lines.get(key);
    const games = seen && seen.games.length && s.games.length ? [...new Set([...seen.games, ...s.games])] : seen ? [] : s.games;
    lines.set(key, { teamId: s.teamId, nickname: s.nickname, replaces: memberName.get(s.replacedMemberId ?? '') ?? null, games: [...games].sort((x, y) => x - y) });
  }
  return [...lines.values()];
}

export function buildMatchDetail(rows: DetailRows): MatchDetail {
  const { match } = rows;
  return {
    id: match.id,
    games: gameDetails(rows),
    rosters: Object.fromEntries([...new Set(rows.members.map((m) => m.teamId))].map((id) => [id, roster(rows, id)])),
    standins: standinLines(rows),
    penalties: match.draftPenalties.map((p) => ({ teamId: p.teamId, level: p.level, games: p.games, reason: p.reason?.trim() || null })),
    casters: casters(rows),
  };
}
