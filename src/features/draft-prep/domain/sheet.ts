// The cheat sheet a captain copies for the team's Discord: the order in which both teams pick, the
// heroes of each player, and the planned draft for both ways it can start (who starts is settled only in
// the lobby). The live tool's text, line by line; its words come from the messages. A position stands in
// a line as ⟦Mid⟧ (⟦#Mid⟧: only its icon), drawn as an icon on the page and written out in the copy. Pure.

import { DATA_LABEL, ROLE_SHORT, dataLevel, planDraft, predictOrder, roleLabel, type DraftInput, type PlanStep, type PlayerModel } from '@/lib/draft-prep/engine';

export type SheetWord = 'versus' | 'theirOrder' | 'theirHeroes' | 'ourOrder' | 'weStart' | 'theyStart' | 'ourBans' | 'theirBans' | 'ourPicks';

export interface SheetSource {
  input: DraftInput;
  rival: string;
  /** When the match is, in words, and of how many games; null without a planned match. */
  when: string | null;
  bestOf: number | null;
  word: (key: SheetWord) => string;
  hero: (id: number) => string;
}

/** The heroes a player will most likely play, best first; one the captain ruled out never appears. */
export const topHeroes = (pm: PlayerModel, n = 5): number[] =>
  [...pm.like.entries()].filter(([, l]) => l > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([h]) => h);

function planLines({ input, word, hero }: SheetSource, usFirst: boolean): string[] {
  const plan = planDraft({ ...input, usFirst, steps: input.steps.map(() => null), assign: {} });
  const list = (steps: PlanStep[], who = false) => steps.map((x) => `${x.i + 1}. ${hero(x.hero)}${who && x.player ? ` (${x.player.p.name})` : ''}`).join(', ');
  return [
    '',
    `**${word(usFirst ? 'weStart' : 'theyStart')}:**`,
    `${word('ourBans')}: ${list(plan.filter((x) => x.us && !x.pick))}`,
    `${word('theirBans')}: ${list(plan.filter((x) => !x.us && !x.pick))}`,
    `${word('ourPicks')}: ${list(plan.filter((x) => x.us && x.pick), true)}`,
  ];
}

export function sheetLines(source: SheetSource): string[] {
  const { input, rival, when, bestOf, word, hero } = source;
  const orderLine = (label: SheetWord, habits: DraftInput['habitsUs'], players: PlayerModel[]) =>
    `**${word(label)}:** ${predictOrder(habits, players).map((o) => `${o.k + 1}. ${o.pm.p.name} ⟦#${o.pm.p.role ?? ''}⟧`).join(' → ')}`;
  return [
    `**${word('versus')} ${rival}**${when ? ` · ${when}` : ''}${bestOf ? ` · Bo${bestOf}` : ''}`,
    orderLine('theirOrder', input.habitsThem, input.them.players),
    `**${word('theirHeroes')}:**`,
    ...predictOrder(input.habitsThem, input.them.players).map((o) => {
      const level = dataLevel(o.pm.p);
      return `• ${o.pm.p.name} — ⟦${o.pm.p.role ?? ''}⟧: ${topHeroes(o.pm, 4).map(hero).join(', ')}${level === 'none' || level === 'low' ? ` _(${DATA_LABEL[level]})_` : ''}`;
    }),
    orderLine('ourOrder', input.habitsUs, input.us.players),
    ...planLines(source, true),
    ...planLines(source, false),
  ];
}

const ROLE = /⟦(#?)([^⟧]*)⟧/g;

/** The text for Discord: its own marks for bold, positions in words. */
export const sheetText = (lines: readonly string[]): string => lines.map((l) => l
  .replace(ROLE, (_, short: string, role: string) => (short ? (ROLE_SHORT[role] ? `(${ROLE_SHORT[role]})` : '') : roleLabel(role || undefined))).replace(/ +$/, '')).join('\n');

export interface SheetLine { bold: boolean; /** Text, or a position: its icon, with its name unless `short`. */ parts: (string | { role: string; short: boolean })[] }
/** The same lines as the page draws them. */
export const sheetView = (lines: readonly string[]): SheetLine[] => lines.map((l) => ({
  bold: l.startsWith('**'),
  parts: l.replace(/\*\*/g, '').replace(/_\((.*)\)_/, '($1)').split(/(⟦#?[^⟧]*⟧)/).flatMap((part): SheetLine['parts'] => {
    const role = /^⟦(#?)([^⟧]*)⟧$/.exec(part);
    if (!role) return part ? [part] : [];
    return role[2] ? [{ role: role[2], short: !!role[1] }] : [];
  }),
}));
