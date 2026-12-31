// What the pages of match preparation read out of the engine: a player's heroes by period, the bans that
// stop them, what to do or to expect at the next step, every hero by one question for the board, and a
// team's earlier drafts. The maths is the engine's (src/lib/draft-prep/engine.ts); here its answers are
// put in order and named. Pure.

import type { Model } from '@/features/stats';
import {
  isUs, predictBan, predictPick, suggestBan, suggestPick, viewOf, type DraftInput, type Guess, type PlayerModel, type Suggestion, type Window,
} from '@/lib/draft-prep/engine';

export interface Record { games: number; wins: number }
/** The player's tournament games with a hero in a period. */
export function gamesWith(pm: PlayerModel, hero: number, window: Window = 'all'): Record {
  const cell = pm.p.heroes.get(hero)?.cells.T[window];
  return { games: cell?.g ?? 0, wins: cell?.w ?? 0 };
}

export type Sort = Window | 'chance';
/** Everything a player plays or may well play, by how likely they are to pick it or by games in a period. */
export function poolOf(pm: PlayerModel, sort: Sort, n: number): number[] {
  const chance = (h: number) => pm.like.get(h) ?? 0;
  const by = (h: number) => (sort === 'chance' ? chance(h) : gamesWith(pm, h, sort).games + chance(h) * 1e-3);
  return [...new Set([...pm.p.heroes.keys(), ...[...pm.like].filter(([, l]) => l > 0.01).map(([h]) => h)])].filter((h) => chance(h) > 0).sort((a, b) => by(b) - by(a)).slice(0, n);
}

/** The engine's reasons, whole and short enough for a row. */
export const say = (label: string): string => label.replace(/^odbiera: (.+?) — (\d+)% że wybiera/, 'zabiera bohatera graczowi $1 ($2% szans, że wybierze').replace(/(\(\d+% szans, że wybierze przed naszymi następnymi banami)$/, '$1)').replace(' — ', ', ');
export const brief = (label: string): string => label.replace(/^odbiera: (.+?) — .*$/, 'przeciw: $1').replace(' — ', ', ');

export interface Stop { hero: number; parts: Suggestion['parts'] }
/** Up to four bans that take this player's heroes away, whatever is on the board. */
export function stopsOf(input: DraftInput, pm: PlayerModel): Stop[] {
  const alone = { ...input, steps: input.steps.map(() => null), assign: {}, them: { ...input.them, players: [pm] } };
  const takes = (s: Suggestion) => s.parts.find((p) => p.label.startsWith('odbiera'))?.v ?? 0;
  return suggestBan(alone, { ...viewOf(alone), freeThem: [pm] }).filter((s) => takes(s) > 0).sort((a, b) => takes(b) - takes(a)).slice(0, 4).map(({ hero, parts }) => ({ hero, parts }));
}

export interface Idea {
  hero: number;
  /** Our pick: the player it is for. */
  owner?: string;
  who?: string;
  text: string;
  /** From 0 to 1, among those listed. */
  strength: number;
  /** Theirs: how likely it is. */
  chance?: number;
  /** Ours: what speaks for it and against it. */
  parts?: Suggestion['parts'];
  reason?: string;
}

function ideasOf(list: Suggestion[], pick: boolean, n: number): Idea[] {
  const top = list.slice(0, n);
  const [most, least] = [top[0]?.score ?? 0, top[top.length - 1]?.score ?? 0];
  return top.map((s) => ({
    hero: s.hero, owner: pick ? s.player?.p.key : undefined, who: s.player?.p.name, parts: s.parts,
    strength: most > least ? 0.15 + (0.85 * (s.score - least)) / (most - least) : 1,
    text: [...s.parts].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2).map((p) => brief(p.label)).join(', '),
  }));
}
const guessesOf = (list: Guess[], n: number): Idea[] => list.slice(0, n).map((g) => ({
  hero: g.hero, who: g.reason.startsWith('banują') ? undefined : g.player?.p.name, text: say(g.reason), strength: g.p / (list[0]?.p || 1), chance: g.p, reason: g.reason,
}));

export interface Advice { /** The step, from 0. */ step: number; done: boolean; ours: boolean; pick: boolean; ideas: Idea[] }
/** What to do, or what to expect, at the next step. */
export function adviceOf(input: DraftInput, n: number): Advice {
  const view = viewOf(input);
  const step = view.next;
  if (step >= input.order.length) return { step, done: true, ours: false, pick: false, ideas: [] };
  const [ours, pick] = [isUs(input, step), input.order[step].pick];
  const ideas = ours ? ideasOf(pick ? suggestPick(input, view) : suggestBan(input, view), pick, n) : guessesOf(pick ? predictPick(input, view, 'them') : predictBan(input, view, 'them'), n);
  return { step, done: false, ours, pick, ideas };
}

export interface PastMove { hero: number; pick: boolean; theirs: boolean; /** Who played a picked hero. */ who?: string }
export interface PastDraft { id: string; /** The team they played. */ opponent: string; won: boolean; /** They started the draft. */ began: boolean; start: number; moves: PastMove[] }
export interface PastDrafts { drafts: PastDraft[]; wins: number; began: number; bans: [number, number][]; picks: [number, number][]; first: [number, number][] }

const most = (heroes: number[], n: number): [number, number][] => {
  const counts = new Map<number, number>();
  for (const h of heroes) counts.set(h, (counts.get(h) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n);
};

/** A team's drafts in this tournament, the newest first, and what it does again and again. */
export function pastDrafts(model: Model, teamId: string): PastDrafts {
  const drafts = model.games.filter((g) => g.radiant === teamId || g.dire === teamId).sort((a, b) => b.start - a.start).map((g): PastDraft => {
    const side = g.radiant === teamId ? 0 : 1;
    const moves = [...g.pb].sort((a, b) => a[3] - b[3]);
    const who = new Map(g.perfs.map((p) => [p.heroId, p.player?.name]));
    return {
      id: String(g.id), opponent: side === 0 ? g.dire : g.radiant, won: (g.radiantWin ? 0 : 1) === side, began: moves[0]?.[2] === side, start: g.start,
      moves: moves.map(([hero, pick, of]) => ({ hero, pick: !!pick, theirs: of === side, who: pick ? who.get(hero) : undefined })),
    };
  });
  const own = (pick: boolean) => drafts.flatMap((d) => d.moves.filter((m) => m.theirs && m.pick === pick).map((m) => m.hero));
  return {
    drafts, wins: drafts.filter((d) => d.won).length, began: drafts.filter((d) => d.began).length,
    bans: most(own(false), 6), picks: most(own(true), 6), first: most(drafts.flatMap((d) => d.moves.find((m) => m.theirs && m.pick)?.hero ?? []), 4),
  };
}
