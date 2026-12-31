// What every page of Statystyki knows about the season's people: each player and team once, with their
// picture, colour, most played hero and address, so that a page's own data can name them by id. The
// addresses and the colours are other features' (Drużyny, the schedule); the page's loader brings them
// as `StatsLinks`. Pure; plain JSON.

import type { Model, PlayerX, TeamX } from '../model';

export interface StatsPerson {
  id: string;
  name: string;
  avatar: string | null;
  /** The team they play for: their roster's, for a stand-in the one they played most with. */
  team: string | null;
  role: string | null;
  /** Their name in addresses, inside their team's; null for one without a page. */
  slug: string | null;
  /** The hero they played most; 0 when unknown. */
  hero: number;
  games: number;
}

export interface StatsClub {
  id: string;
  name: string;
  tag: string | null;
  logo: string | null;
  color: string;
  slug: string | null;
  hero: number;
  games: number;
}

export interface StatsDirectory {
  /** The tournament's format, as the statistics cut a season by it (`seasonPeriods`). */
  format: string;
  people: StatsPerson[];
  clubs: StatsClub[];
  /** The heroes' names by id. */
  heroes: Record<number, string>;
}

/** Addresses and colours of what the statistics name. */
export interface StatsLinks {
  team: (id: string) => { slug: string; color: string } | null;
  /** A player by the account their games are counted under. */
  player: (id: string) => { slug: string; team: string } | null;
  /** A match's name in addresses. */
  match: (id: string) => string | null;
}

export const topHeroOf = (p: PlayerX | undefined): number => p?.heroes.find((h) => h.heroId)?.heroId ?? 0;
export const topHeroOfTeam = (x: TeamX | undefined): number => x?.heroPicks.find((h) => h.heroId)?.heroId ?? 0;

const FALLBACK_COLOR = 'var(--accent)';

export function statsDirectory(model: Model, links: StatsLinks, format: string, heroName: (id: number) => string): StatsDirectory {
  const heroes = new Set([...model.heroes.map((h) => h.heroId), ...model.perfs.map((p) => p.heroId)]);
  return {
    format,
    people: model.players.filter((p) => p.games > 0).map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar ?? null, team: p.team?.id ?? null, role: p.role ?? null,
      slug: links.player(p.id)?.slug ?? null, hero: topHeroOf(p), games: p.games,
    })),
    clubs: model.teams.map((t) => {
      const link = links.team(t.id);
      return { id: t.id, name: t.name.trim(), tag: t.tag?.trim() || null, logo: t.logoUrl ?? null, color: link?.color ?? FALLBACK_COLOR, slug: link?.slug ?? null, hero: topHeroOfTeam(t), games: t.games.length };
    }),
    heroes: Object.fromEntries([...heroes].filter((id) => id > 0).map((id) => [id, heroName(id)])),
  };
}
