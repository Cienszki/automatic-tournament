// Bliźniacy: how alike two players play. A player's style is eight averages, each as its place among all
// players (`profiles`); two styles are as far apart as those places are. Pure.

import type { Model } from '../model';
import { profiles, SUBJECTS } from '../season';
import { firstPlayer } from './dossier';
import { short } from './leaders';

export const TRAITS = SUBJECTS.map((s) => s.key);
/** Places from 0 to 1, in the order of `TRAITS`. */
export type Style = number[];
export interface TwinsView { first: string; styles: Record<string, Style> }

export function twinsView(model: Model): TwinsView {
  const styles = [...profiles(model, false)].map(([id, p]): [string, Style] => [id, SUBJECTS.map((s) => short(p[s.key] ?? 0.5))]);
  const first = firstPlayer(model);
  return { first: styles.some(([id]) => id === first) ? first : styles[0]?.[0] ?? '', styles: Object.fromEntries(styles) };
}

export const alike = (a: Style, b: Style): number => 1 - Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0) / a.length);

/** Everybody else, the most alike first. */
export function nearest({ styles }: TwinsView, of: string): { id: string; style: Style; share: number }[] {
  const me = styles[of];
  if (!me) return [];
  return Object.entries(styles).filter(([id]) => id !== of).map(([id, style]) => ({ id, style, share: alike(me, style) })).sort((a, b) => b.share - a.share);
}
