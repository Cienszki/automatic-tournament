// One team's page under the band: the line-up, the matches (matches.ts) and how the team plays.
// Every number comes from the stats feature's model, so it is the one the stats pages show. Pure;
// plain JSON.

import type { Words } from '@/features/schedule';
import type { GameX, TeamX } from '@/features/stats';
import { teamMatches, type MatchList } from './matches';
import { playerScore, type MemberRow, type Position, type PubHero, type Season } from './season';

/** A hero with how many games, and how many of them won. */
export interface HeroUse { hero: number; games: number; won: number }
export interface HeroBan { hero: number; games: number }

export interface RosterPlayer {
  slug: string;
  name: string;
  role: Position | null;
  substitute: boolean;
  avatar: string | null;
  mmr: number | null;
  score: number | null;
  /** The best score of the line-up. */
  best: boolean;
  /** The heroes played most: this season's, before the first game the ones of public games. */
  heroes: number[];
  /** Public games of the last six months, and of all time, the most played first. */
  recent: HeroUse[];
  overall: HeroUse[];
}

export interface TeamStyle {
  games: number;
  radiant: number;
  /** Drafts it started, of the drafts known. */
  firstPick: { n: number; of: number };
  /** Seconds and kills, the team's average and every team's. */
  length: { value: number; all: number[]; won: number | null; lost: number | null };
  kills: { value: number; all: number[]; against: number };
  picks: HeroUse[];
  bansAgainst: HeroBan[];
  bansBy: HeroBan[];
}

export interface TeamPage {
  slug: string;
  players: RosterPlayer[];
  coach: string | null;
  matches: MatchList;
  /** Null before the team's first counted game. */
  style: TeamStyle | null;
}

const LISTED = 5;
export const pubHeroes = (list: readonly PubHero[] | undefined): HeroUse[] => (list ?? []).filter((h) => h.heroId > 0).slice(0, LISTED).map((h) => ({ hero: h.heroId, games: h.games, won: h.win }));

function rosterPlayer(season: Season, m: MemberRow): RosterPlayer {
  const x = m.steamId64 ? season.model?.playerById.get(m.steamId64) : undefined;
  const recent = pubHeroes(m.pubs?.recent);
  const played = (x?.heroes ?? []).map((h) => h.heroId).filter((h) => h > 0);
  return {
    slug: season.playerSlugOf.get(m.id)!, name: m.nickname.trim(), role: m.position, substitute: m.kind === 'substitute', avatar: m.avatarUrl,
    mmr: m.mmr && m.mmr > 0 ? m.mmr : null, score: playerScore(season, m.steamId64), best: false,
    heroes: (played.length ? played : recent.map((h) => h.hero)).slice(0, 3), recent, overall: pubHeroes(m.pubs?.overall),
  };
}

function roster(season: Season, teamId: string): RosterPlayer[] {
  const players = (season.rosters.get(teamId) ?? []).map((m) => rosterPlayer(season, m));
  const best = Math.max(...players.map((p) => p.score ?? -Infinity));
  return players.map((p) => ({ ...p, best: p.score !== null && p.score === best }));
}

/** In how many of the team's drafts it had the first pick; a game without a draft is not counted. */
function firstPicks(team: TeamX): TeamStyle['firstPick'] {
  const drafts = team.games.flatMap((g: GameX) => {
    const first = g.pb.filter((p) => p[1]).sort((a, b) => a[3] - b[3])[0];
    return first ? [(first[2] === 0 ? g.radiant : g.dire) === team.id] : [];
  });
  return { n: drafts.filter(Boolean).length, of: drafts.length };
}

const MOST_HEROES = 4;

function teamStyle(season: Season, teamId: string): TeamStyle | null {
  const x = season.model?.teamById.get(teamId);
  if (!x || x.games.length === 0) return null;
  const all = season.model!.teams;
  const bans = (list: TeamX['bansBy']): HeroBan[] => list.filter((h) => h.heroId > 0).slice(0, MOST_HEROES).map((h) => ({ hero: h.heroId, games: h.count }));
  return {
    games: x.games.length, radiant: x.radiant.games, firstPick: firstPicks(x),
    length: { value: x.avg.duration, all: all.map((t) => t.avg.duration), won: x.avg.winDuration, lost: x.avg.lossDuration },
    kills: { value: x.avg.kills, all: all.map((t) => t.avg.kills), against: x.avg.deaths },
    picks: x.heroPicks.filter((h) => h.heroId > 0).slice(0, MOST_HEROES).map((h) => ({ hero: h.heroId, games: h.games, won: h.wins })),
    bansAgainst: bans(x.bansAgainst), bansBy: bans(x.bansBy),
  };
}

export function teamPage(season: Season, words: Words, teamId: string): TeamPage {
  const coach = season.coaches ? season.rows.members.find((m) => m.teamId === teamId && m.kind === 'coach' && m.leftAt === null) : undefined;
  return {
    slug: season.slugOf.get(teamId)!,
    players: roster(season, teamId),
    coach: coach?.nickname.trim() || null,
    matches: teamMatches(season, words, teamId),
    style: teamStyle(season, teamId),
  };
}

/** Every hero a page draws, for its names and pictures. */
export function heroesOf(page: TeamPage): number[] {
  const lineups = [page.matches.next, ...page.matches.rest].flatMap((m) => m?.games ?? []).flatMap((g) => [...g.ours, ...g.theirs]);
  const { style } = page;
  return [...new Set([
    ...page.players.flatMap((p) => [...p.heroes, ...p.recent.map((h) => h.hero), ...p.overall.map((h) => h.hero)]),
    ...lineups.map((h) => h.hero),
    ...(style ? [...style.picks, ...style.bansAgainst, ...style.bansBy].map((h) => h.hero) : []),
  ])];
}
