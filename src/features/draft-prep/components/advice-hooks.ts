'use client';

// The engine's answers as the pages ask for them, reckoned again only when what they follow from changes.

import { useDeferredValue, useMemo } from 'react';
import { dataLevel, planDraft, predictOrder, type PlanStep, type PlayerModel } from '@/lib/draft-prep/engine';
import { adviceOf, pastDrafts, stopsOf, type Advice, type PastDrafts, type Stop } from '../domain/advice';
import { usePrep, type SideKey } from './prep-state';
import { percent } from './pieces';

type Order = ReturnType<typeof predictOrder>;

/** The order a team will likely pick in, and whether its own drafts say so or only what is usual. */
export function useOrder(side: SideKey): { list: Order; of: (player: string) => Order[number] | undefined; known: boolean } {
  const { input } = usePrep();
  const list = useMemo(() => (input ? predictOrder(side === 'us' ? input.habitsUs : input.habitsThem, input[side].players) : []), [input, side]);
  return { list, of: (player) => list.find((o) => o.pm.p.key === player), known: !!(side === 'us' ? input?.habitsUs : input?.habitsThem)?.games };
}

export function useStops(pm: PlayerModel | undefined): Stop[] {
  const { input } = usePrep();
  return useMemo(() => (input && pm ? stopsOf(input, pm) : []), [input, pm]);
}

/** The expected draft by step: from an empty board, or on from what has been played. */
export function usePlan(from: 'empty' | 'now'): Map<number, PlanStep> {
  const { input } = usePrep();
  const latest = useDeferredValue(input);
  return useMemo(() => new Map((latest ? planDraft(from === 'empty' ? { ...latest, steps: latest.steps.map(() => null), assign: {} } : latest) : []).map((x) => [x.i, x])), [latest, from]);
}

export function useAdvice(n: number): Advice | null {
  const { input } = usePrep();
  return useMemo(() => input && adviceOf(input, n), [input, n]);
}

export function usePastDrafts(): PastDrafts | null {
  const { model, them } = usePrep();
  return useMemo(() => model && pastDrafts(model, them.team.id), [model, them.team.id]);
}

/** Little is known about three or more of the ten: the estimates are a rough guide. */
export function useThin(): boolean {
  const { us, them } = usePrep();
  return [...us.players, ...them.players].filter((pm) => ['none', 'low'].includes(dataLevel(pm.p))).length >= 3;
}

export interface Lit { value: number; text: string }
/** Which heroes the board lights for the next step, how strongly (0 to 1), and what it says of them. */
export function useLit(): Map<number, Lit> {
  const advice = useAdvice(12);
  return useMemo(() => new Map((advice?.ideas ?? []).map((x) => [x.hero, { value: x.strength, text: x.chance === undefined ? x.text : `${percent(x.chance)}, ${x.text}` }])), [advice]);
}
