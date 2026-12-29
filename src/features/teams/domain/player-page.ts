// A player's panel: who they are and their accounts, the season's numbers, the heroes, and every game
// with its points for the chart. Private things stay out: the row's contact details and the proof of
// their MMR are not even read (queries.ts). Pure; plain JSON.

import { matchPlace, type Words } from '@/features/schedule';
import type { Place } from '@/features/site';
import type { Perf } from '@/features/stats';
import { dayOf, roundOf } from './matches';
import { playerScore, standingAmong, type MemberRow, type Position, type Season, type Standing } from './season';
import { takesPart } from './status';
import { pubHeroes, type HeroUse } from './team-page';

export interface AccountLinks { name: string; links: { site: 'Steam' | 'Dotabuff' | 'OpenDota'; href: string }[] }

export interface PlayerGame {
  id: string;
  match: string;
  place: Place;
  rival: string | null;
  rivalName: string;
  date: string;
  round: string;
  hero: number;
  won: boolean;
  /** Kills, deaths, assists. */
  kda: [number, number, number];
  gpm: number;
  /** Null for a game that has no score (a stand-in's). */
  points: number | null;
}

export interface PlayerPage {
  slug: string;
  name: string;
  role: Position | null;
  substitute: boolean;
  avatar: string | null;
  mmr: number | null;
  account: AccountLinks | null;
  /** Other accounts the player gave at sign-up, at most three. */
  others: AccountLinks[];
  record: [number, number] | null;
  /** Averages per game. */
  kda: [number, number, number] | null;
  /** The average points and their place among players of the same role. */
  score: Standing | null;
  season: HeroUse[];
  recent: HeroUse[];
  overall: HeroUse[];
  /** The oldest first. */
  games: PlayerGame[];
}

const STEAM_BASE = BigInt('76561197960265728');
const OTHERS = 3;

/** Steam, Dotabuff and OpenDota of an account: from its Steam id, or only Steam from a profile's address. */
export function accountLinks({ steamId64, profileUrl }: { steamId64?: string | null; profileUrl?: string | null }): AccountLinks | null {
  const id64 = steamId64 ?? /\/profiles\/(\d{17})/.exec(profileUrl ?? '')?.[1];
  if (id64 && /^\d{17}$/.test(id64)) {
    const id = String(BigInt(id64) - STEAM_BASE);
    return { name: id, links: [
      { site: 'Steam', href: `https://steamcommunity.com/profiles/${id64}` },
      { site: 'Dotabuff', href: `https://www.dotabuff.com/players/${id}` },
      { site: 'OpenDota', href: `https://www.opendota.com/players/${id}` },
    ] };
  }
  const steam = profileUrl && /^https:\/\/steamcommunity\.com\/id\/([\w-]+)\/?$/.exec(profileUrl);
  return steam ? { name: steam[1], links: [{ site: 'Steam', href: steam[0] }] } : null;
}

function gamesOf(season: Season, words: Words, perfs: readonly Perf[]): PlayerGame[] {
  return [...perfs].sort((a, b) => a.game.start - b.game.start || (a.game.id < b.game.id ? -1 : 1)).map((p) => {
    const rival = p.radiant ? p.game.direTeam : p.game.radiantTeam;
    const match = season.schedule.season.byId.get(p.game.matchId);
    return {
      id: p.game.id, match: p.game.matchId, place: matchPlace(match ?? { id: p.game.matchId, slug: null }), rival: rival?.id ?? null, rivalName: rival?.name ?? '?',
      date: dayOf(season, match?.at ?? (p.game.start * 1000 || null)), round: match ? roundOf(season, words, match) : '',
      hero: p.heroId, won: p.win, kda: [p.kills, p.deaths, p.assists], gpm: Math.round(p.gpm), points: Number.isFinite(p.score) ? p.score : null,
    };
  });
}

/** The player's place among everyone on a roster with the same role. */
function scoreInRole(season: Season, m: MemberRow): Standing | null {
  const sameRole = [...season.rosters].flatMap(([team, list]) => (takesPart(season.teamById.get(team)) ? list : [])).filter((x) => x.position === m.position);
  return standingAmong(playerScore(season, m.steamId64), sameRole.map((x) => playerScore(season, x.steamId64)));
}

export function playerPage(season: Season, words: Words, m: MemberRow): PlayerPage {
  const x = m.steamId64 ? season.model?.playerById.get(m.steamId64) : undefined;
  const perfs = x?.perfs ?? [];
  const average = (f: (p: Perf) => number) => perfs.reduce((s, p) => s + f(p), 0) / perfs.length;
  return {
    slug: season.playerSlugOf.get(m.id)!, name: m.nickname.trim(), role: m.position, substitute: m.kind === 'substitute', avatar: m.avatarUrl,
    mmr: m.mmr && m.mmr > 0 ? m.mmr : null,
    account: accountLinks(m),
    others: m.smurfAccounts.slice(0, OTHERS).flatMap((a) => accountLinks(a) ?? []),
    record: x && perfs.length ? [x.wins, x.losses] : null,
    kda: perfs.length ? [average((p) => p.kills), average((p) => p.deaths), average((p) => p.assists)] : null,
    score: scoreInRole(season, m),
    season: (x?.heroes ?? []).filter((h) => h.heroId > 0).slice(0, 3).map((h) => ({ hero: h.heroId, games: h.games, won: h.wins })),
    recent: pubHeroes(m.pubs?.recent), overall: pubHeroes(m.pubs?.overall),
    games: gamesOf(season, words, perfs),
  };
}

export const heroesOfPlayer = (p: PlayerPage): number[] => [...new Set([...p.season, ...p.recent, ...p.overall].map((h) => h.hero).concat(p.games.map((g) => g.hero)))];
