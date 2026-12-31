// Kolekcja bohaterów: the heroes each team has played, among all there are, by attribute. Pure.

import { allHeroes, heroAttr, heroName, type HeroAttr } from '../heroes';
import type { Model } from '../model';
import { firstTeam } from './fingerprints';

const ATTRS: readonly HeroAttr[] = ['str', 'agi', 'int', 'all'];

export interface CollectionView {
  first: string;
  /** Every hero of the game by attribute, by name. */
  groups: { attr: HeroAttr; heroes: { id: number; name: string }[] }[];
  /** The largest collection first; a team's heroes with their games and wins, the most played first. */
  teams: { id: string; heroes: [hero: number, games: number, wins: number][] }[];
}

export function collectionView(model: Model): CollectionView {
  const named = allHeroes().map((id) => ({ id, name: heroName(id) })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return {
    first: firstTeam(model),
    groups: ATTRS.map((attr) => ({ attr, heroes: named.filter((h) => heroAttr(h.id) === attr) })),
    teams: model.teams.filter((t) => t.games.length).sort((a, b) => b.heroPicks.length - a.heroPicks.length)
      .map((t) => ({ id: t.id, heroes: t.heroPicks.map((h): [number, number, number] => [h.heroId, h.games, h.wins]) })),
  };
}
