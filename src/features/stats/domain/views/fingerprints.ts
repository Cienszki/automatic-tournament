// Odciski drużyn: twelve averages of each team, with its place among the others. Pure.

import type { Model, TeamX } from '../model';
import { pctRank } from '../rank';
import { eloTable } from '../teasers';
import { short } from './leaders';

const NEVER = 9e9;
const TRAITS = [
  { key: 'kills', get: (t: TeamX) => t.avg.kills }, { key: 'deaths', get: (t: TeamX) => t.avg.deaths, low: true },
  { key: 'damage', get: (t: TeamX) => t.avg.heroDamage }, { key: 'firstBlood', get: (t: TeamX) => t.avg.fbRate ?? 0 },
  { key: 'gold', get: (t: TeamX) => t.avg.gpm }, { key: 'winTime', get: (t: TeamX) => t.avg.winDuration ?? NEVER, low: true },
  { key: 'sieges', get: (t: TeamX) => t.avg.towerDamage }, { key: 'roshans', get: (t: TeamX) => t.avg.roshans },
  { key: 'wards', get: (t: TeamX) => t.avg.wards }, { key: 'dewards', get: (t: TeamX) => t.avg.dewards },
  { key: 'stacks', get: (t: TeamX) => t.avg.stacks }, { key: 'healing', get: (t: TeamX) => t.avg.heroHealing },
] as const satisfies readonly { key: string; get: (t: TeamX) => number; low?: boolean }[];
export type TraitKey = (typeof TRAITS)[number]['key'];

/** `share`: how much of the league they beat, from 0 to 1. `value` is null for a time that never was. */
export interface TraitOf { key: TraitKey; value: number | null; share: number; place: number }
export interface Fingerprint { wins: number; losses: number; radiant: [number, number]; dire: [number, number]; traits: TraitOf[] }
export interface FingerprintsView { first: string; teams: Record<string, Fingerprint> }

/** The best rated team now: the one the pages about a team open on. */
export const firstTeam = (model: Model): string => eloTable(model).find((x) => x.t.games.length)?.t.id ?? '';

export function fingerprintsView(model: Model): FingerprintsView {
  const teams = model.teams.filter((t) => t.games.length);
  return {
    first: firstTeam(model),
    teams: Object.fromEntries(teams.map((t): [string, Fingerprint] => [t.id, {
      wins: t.wins, losses: t.losses, radiant: [t.radiant.wins, t.radiant.games - t.radiant.wins], dire: [t.dire.wins, t.dire.games - t.dire.wins],
      traits: TRAITS.map((x) => {
        const [mine, all] = [x.get(t), teams.map(x.get)];
        const low = 'low' in x;
        const rank = pctRank(all, mine);
        return { key: x.key, value: mine === NEVER ? null : short(mine), share: Math.round((low ? 1 - rank : rank) * 1000) / 1000, place: all.filter((v) => (low ? v < mine : v > mine)).length + 1 };
      }),
    }])),
  };
}
