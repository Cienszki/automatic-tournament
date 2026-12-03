// What the match dialog shows beyond the match's card: games with their players, rosters,
// stand-ins, draft penalties and casters. Built from rows by a pure function. Names are data; every
// other word is the dialog's.

export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';

/** One player in one game. */
export interface PlayerLine {
  steamId64: string;
  /** Null when no roster, stand-in request or player profile names this account. */
  nickname: string | null;
  /** `guest`: neither on the roster nor a stand-in of this match. */
  role: 'registered' | 'standin' | 'guest';
  /** The player a stand-in plays for, when the request names one. */
  replaces: string | null;
  mmr: number | null;
  hero: string | null;
  kills: number;
  deaths: number;
  assists: number;
  gpm: number;
  xpm: number;
}

export interface GameDetail {
  number: number;
  dotaMatchId: number | null;
  forfeit: boolean;
  durationSeconds: number | null;
  winnerTeamId: string | null;
  a: PlayerLine[];
  b: PlayerLine[];
}

export interface RosterStandin { nickname: string; mmr: number | null; games: number[] }
export interface RosterPlayer { nickname: string; position: Position | null; mmr: number | null; standins: RosterStandin[] }
export interface StandinLine { teamId: string; nickname: string; replaces: string | null; games: number[] }
export interface PenaltyLine { teamId: string; level: 1 | 2 | 3; games: number[]; reason: string | null }
export interface CasterLine { name: string; avatarUrl: string | null; streamUrl: string | null; main: boolean }

export interface MatchDetail {
  id: string;
  games: GameDetail[];
  /** The current rosters, only for a match not finished yet. */
  rosters: { a: RosterPlayer[]; b: RosterPlayer[] } | null;
  standins: StandinLine[];
  penalties: PenaltyLine[];
  /** Main caster first; only for a match not finished yet. */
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
  }[];
  performances: readonly {
    gameId: string; steamId64: string; teamId: string | null; heroName: string | null; kills: number; deaths: number; assists: number;
    gpm: number; xpm: number; profileName: string | null;
  }[];
  /** Roster entries of the two teams, those who left included: they may have played. */
  members: readonly {
    id: string; teamId: string; steamId64: string | null; nickname: string; kind: 'player' | 'substitute' | 'coach'; position: Position | null;
    mmr: number | null; left: boolean;
  }[];
  /** Approved requests, in the order they were made. */
  standins: readonly {
    teamId: string; steamId64: string | null; nickname: string; mmr: number | null; replacedMemberId: string | null; games: number[];
  }[];
  /** In the order they took the match. */
  casters: readonly { name: string | null; avatarUrl: string | null; streamUrl: string | null; isMain: boolean }[];
}

const PLAYERS_PER_SIDE = 5;
const POSITION_ORDER: Record<Position, number> = { carry: 1, mid: 2, offlane: 3, soft_support: 4, hard_support: 5 };
/** An MMR of 0 stands for "not given" here, as on the old page. */
const shownMmr = (mmr: number | null) => (mmr && mmr > 0 ? mmr : null);

type Who = Pick<PlayerLine, 'nickname' | 'role' | 'replaces' | 'mmr'>;

/** Who each account is in this match: a stand-in of it, else on one of the rosters (the current entry first). */
function people(rows: DetailRows): Map<string, Who> {
  const memberName = new Map(rows.members.map((m) => [m.id, m.nickname]));
  const who = new Map<string, Who>();
  const players = rows.members.filter((m) => m.kind !== 'coach');
  for (const m of [...players].sort((a, b) => Number(b.left) - Number(a.left))) {
    if (m.steamId64) who.set(m.steamId64, { nickname: m.nickname, role: 'registered', replaces: null, mmr: m.left ? null : shownMmr(m.mmr) });
  }
  for (const s of rows.standins) {
    if (s.steamId64) who.set(s.steamId64, { nickname: s.nickname, role: 'standin', replaces: memberName.get(s.replacedMemberId ?? '') ?? null, mmr: null });
  }
  return who;
}

function winnerOf(game: DetailRows['games'][number], match: DetailRows['match']): string | null {
  if (game.forfeitTeamId) return game.forfeitTeamId === match.teamAId ? match.teamBId : match.teamAId;
  if (game.radiantWin === null) return null;
  return game.radiantWin ? game.radiantTeamId : game.direTeamId;
}

function gameDetails(rows: DetailRows): GameDetail[] {
  const who = people(rows);
  const side = (gameId: string, teamId: string | null): PlayerLine[] => rows.performances
    .filter((p) => p.gameId === gameId && p.teamId !== null && p.teamId === teamId)
    .sort((x, y) => y.kills + y.assists - (x.kills + x.assists) || x.deaths - y.deaths || (x.steamId64 < y.steamId64 ? -1 : 1))
    .slice(0, PLAYERS_PER_SIDE)
    .map((p) => ({
      steamId64: p.steamId64,
      ...(who.get(p.steamId64) ?? { nickname: p.profileName, role: 'guest' as const, replaces: null, mmr: null }),
      hero: p.heroName, kills: p.kills, deaths: p.deaths, assists: p.assists, gpm: p.gpm, xpm: p.xpm,
    }));
  return [...rows.games].sort((x, y) => x.number - y.number).map((g) => ({
    number: g.number, dotaMatchId: g.dotaMatchId, forfeit: g.isForfeit, durationSeconds: g.durationSeconds,
    winnerTeamId: winnerOf(g, rows.match),
    a: g.isForfeit ? [] : side(g.id, rows.match.teamAId),
    b: g.isForfeit ? [] : side(g.id, rows.match.teamBId),
  }));
}

function roster(rows: DetailRows, teamId: string | null): RosterPlayer[] {
  return rows.members
    .filter((m) => m.teamId === teamId && !m.left && m.kind !== 'coach')
    .sort((x, y) => Number(x.kind === 'substitute') - Number(y.kind === 'substitute')
      || (x.position ? POSITION_ORDER[x.position] : 9) - (y.position ? POSITION_ORDER[y.position] : 9))
    .map((m) => ({
      nickname: m.nickname, position: m.position, mmr: shownMmr(m.mmr),
      standins: rows.standins
        .filter((s) => s.teamId === teamId && s.replacedMemberId === m.id)
        .map((s) => ({ nickname: s.nickname, mmr: shownMmr(s.mmr), games: [...s.games].sort((x, y) => x - y) }))
        .sort((x, y) => (x.games[0] ?? 0) - (y.games[0] ?? 0)),
    }));
}

/** A person's own address for a picture or a stream: shown only when it is a web address (never `javascript:`). */
function webAddress(url: string | null): string | null {
  try {
    return url && /^https?:$/.test(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
}

/** The main caster first; with none marked, whoever took the match first. A caster without a public name is left out. */
function casters(rows: DetailRows): CasterLine[] {
  const named = rows.casters.flatMap((c) => (c.name ? [{ name: c.name, avatarUrl: webAddress(c.avatarUrl), streamUrl: webAddress(c.streamUrl), main: c.isMain }] : []));
  const main = named.find((c) => c.main) ?? named[0];
  return main ? [{ ...main, main: true }, ...named.filter((c) => c !== main).map((c) => ({ ...c, main: false }))] : [];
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
  const finished = match.status === 'completed' || match.status === 'bye';
  return {
    id: match.id,
    games: finished ? gameDetails(rows) : [],
    rosters: finished ? null : { a: roster(rows, match.teamAId), b: roster(rows, match.teamBId) },
    standins: standinLines(rows),
    penalties: match.draftPenalties.map((p) => ({ teamId: p.teamId, level: p.level, games: p.games, reason: p.reason?.trim() || null })),
    casters: finished ? [] : casters(rows),
  };
}
