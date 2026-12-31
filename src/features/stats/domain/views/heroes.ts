// Bohaterowie, Pokój draftu, Meta tygodnia and Duety i kontry: what a season knows about its heroes. Pure.

import { heroAttr, type HeroAttr } from '../heroes';
import type { Model, Perf } from '../model';
import { seasonPeriods } from '../season';

// -- Bohaterowie -------------------------------------------------------------------------------------

export interface HeroStat { id: number; attr: HeroAttr; picks: number; bans: number; wins: number; /** Who plays it, the most first. */ players: [id: string, games: number, wins: number][] }
export interface HeroesView { /** Picks a hero needs to be ranked by its wins. */ least: number; heroes: HeroStat[] }

/** The most rows of players the page has room for. */
const PLAYERS = 10;

export function heroesView(model: Model): HeroesView {
  return {
    least: model.games.length > 30 ? 4 : 2,
    heroes: model.heroes.filter((h) => h.contest > 0 && h.heroId).sort((a, b) => b.contest - a.contest).map((h) => ({
      id: h.heroId, attr: heroAttr(h.heroId), picks: h.picks, bans: h.bans, wins: h.wins,
      players: [...h.players].sort((a, b) => b.games - a.games).slice(0, PLAYERS).map((x): [string, number, number] => [x.player.id, x.games, x.wins]),
    })),
  };
}

// -- Pokój draftu ------------------------------------------------------------------------------------

export interface DraftStep { pick: boolean; /** Of the team that begins. */ first: boolean; /** Which pick or ban it is. */ no: number; total: number; /** The most taken first. */ heroes: [hero: number, times: number][] }
export interface DraftView { steps: DraftStep[]; /** How often the team with the first pick wins. */ firstWins: number }

const [TAKEN, WHOLE] = [18, 10];

export function draftView(model: Model): DraftView {
  const games = model.games.filter((g) => g.pb.length >= WHOLE);
  const steps: { picks: number; first: number; total: number; heroes: Map<number, number> }[] = [];
  let won = 0;
  for (const g of games) {
    const order = [...g.pb].sort((a, b) => a[3] - b[3]);
    const begins = order[0][2];
    const firstPick = order.find((x) => x[1]);
    if (firstPick && (firstPick[2] === 0) === g.radiantWin) won++;
    order.forEach(([hero, pick, team], i) => {
      const s = (steps[i] ??= { picks: 0, first: 0, total: 0, heroes: new Map() });
      s.total++;
      if (pick) s.picks++;
      if (team === begins) s.first++;
      s.heroes.set(hero, (s.heroes.get(hero) ?? 0) + 1);
    });
  }
  let [picks, bans] = [0, 0];
  return {
    // A game with more bans than the others does not make a step of its own.
    steps: steps.filter((s) => s.total >= games.length / 2).map((s) => {
      const pick = s.picks > s.total / 2;
      return { pick, first: s.first > s.total / 2, no: pick ? ++picks : ++bans, total: s.total, heroes: [...s.heroes].filter(([id]) => id).sort((a, b) => b[1] - a[1]).slice(0, TAKEN) };
    }),
    firstWins: games.length ? won / games.length : 0,
  };
}

// -- Meta tygodnia -----------------------------------------------------------------------------------

export interface Contest { hero: number; picks: number; bans: number; wins: number }
/** A hero's share of this part's drafts, and how much it changed against the two parts before. */
export type Wave = [hero: number, share: number, change: number];
export interface MetaPart { key: string; /** The most wanted first. */ contests: Contest[]; /** Null in the first part: there is nothing to compare with. */ up: Wave[] | null; down: Wave[] | null }

/** The most rows of one column. */
const MOVES = 9;

export function contestsIn(perfs: readonly Perf[]): Contest[] {
  const by = new Map<number, Contest>();
  const at = (hero: number) => { const c = by.get(hero) ?? { hero, picks: 0, bans: 0, wins: 0 }; by.set(hero, c); return c; };
  for (const g of new Set(perfs.map((p) => p.game))) for (const [hero, pick] of g.pb) if (hero && !pick) at(hero).bans++;
  for (const p of perfs) if (p.heroId) { const c = at(p.heroId); c.picks++; if (p.win) c.wins++; }
  return [...by.values()].sort((a, b) => b.picks + b.bans - a.picks - a.bans);
}

export function metaView(model: Model, format: string): MetaPart[] {
  const parts = seasonPeriods(model, format).list.filter((p) => p.perfs.length).map((p) => {
    const contests = contestsIn(p.perfs);
    const games = new Set(p.perfs.map((x) => x.game)).size;
    return { key: p.key, contests, share: new Map(contests.map((c) => [c.hero, Math.min(1, (c.picks + c.bans) / games)])) };
  });
  const heroes = [...new Set(parts.flatMap((p) => [...p.share.keys()]))];
  return parts.map((p, i) => {
    const before = parts.slice(Math.max(0, i - 2), i);
    const waves = heroes.map((hero): Wave => {
      const now = p.share.get(hero) ?? 0;
      return [hero, now, before.length ? now - before.reduce((sum, x) => sum + (x.share.get(hero) ?? 0), 0) / before.length : 0];
    });
    const tidy = (w: Wave): Wave => [w[0], Math.round(w[1] * 1000) / 1000, Math.round(w[2] * 1000) / 1000];
    return {
      key: p.key, contests: p.contests.slice(0, 1 + 2 * MOVES),
      up: before.length ? waves.filter((w) => w[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, MOVES).map(tidy) : null,
      down: before.length ? waves.filter((w) => w[2] < 0).sort((a, b) => a[2] - b[2]).slice(0, MOVES).map(tidy) : null,
    };
  });
}

// -- Duety i kontry ----------------------------------------------------------------------------------

export type Company = [hero: number, games: number, wins: number];
export interface HeroCompany { id: number; picks: number; wins: number; /** The best beside it. */ beside: Company[]; /** The hardest against it. */ against: Company[] }
/** Two games won of two say less than nine of ten: each pair starts from one won and one lost. */
export const strength = (games: number, wins: number): number => (wins + 1) / (games + 2);

const COMPANY = 8;

/** The most picked first. */
export function matchupsView(model: Model): HeroCompany[] {
  const beside = new Map<number, Map<number, Company>>();
  const against = new Map<number, Map<number, Company>>();
  const add = (all: typeof beside, a: number, b: number, win: boolean) => {
    const own = all.get(a) ?? new Map<number, Company>();
    all.set(a, own);
    const pair = own.get(b) ?? [b, 0, 0];
    own.set(b, [b, pair[1] + 1, pair[2] + (win ? 1 : 0)]);
  };
  for (const g of model.games) for (const a of g.perfs) for (const b of g.perfs) if (a !== b && a.heroId && b.heroId) add(a.radiant === b.radiant ? beside : against, a.heroId, b.heroId, a.win);
  const best = (list: Map<number, Company> | undefined, sign: 1 | -1) => [...(list?.values() ?? [])].sort((a, b) => sign * (strength(b[1], b[2]) - strength(a[1], a[2])) || b[1] - a[1]).slice(0, COMPANY);
  return model.heroes.filter((h) => h.picks && h.heroId).sort((a, b) => b.picks - a.picks).map((h) => ({ id: h.heroId, picks: h.picks, wins: h.wins, beside: best(beside.get(h.heroId), 1), against: best(against.get(h.heroId), -1) }));
}
