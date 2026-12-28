// The rulebook without React: its paragraphs numbered in reading order, and the ones that answer a
// question best.

import type { BundleRuleParagraph, BundleRuleSection } from '../types';
import { fold } from './slugs';

export interface Numbered { p: BundleRuleParagraph; number: string; depth: number }

/** The paragraphs of a section in reading order, with their numbers (2.1, 2.1.1). */
export function numbered(section: BundleRuleSection, n: number): Numbered[] {
  const out: Numbered[] = [];
  const walk = (parent: string | null, prefix: string, depth: number) => {
    section.paragraphs.filter((p) => p.parentId === parent).forEach((p, i) => { const number = `${prefix}.${i + 1}`; out.push({ p, number, depth }); walk(p.id, number, depth + 1); });
  };
  walk(null, String(n), 0);
  return out;
}

export interface Found { section: BundleRuleSection; hit: Numbered; /** The rarest shared word: how sure the match is. */ sure: number }

/** The paragraphs that answer a question best: shared word stems, rarer words first. No network. */
export function answer(sections: readonly BundleRuleSection[], question: string, max = 3): Found[] {
  const stem = (w: string) => w.slice(0, 5);
  const ask = [...new Set(fold(question).split(' ').filter((w) => w.length > 2).map(stem))];
  if (!ask.length) return [];
  const all = sections.flatMap((section, i) => numbered(section, i + 1).map((hit) => ({ section, hit, words: new Set(fold(`${section.title} ${hit.p.body}`).split(' ').map(stem)) })));
  const weight = new Map(ask.map((w) => [w, Math.log(1 + all.length / (1 + all.filter((x) => x.words.has(w)).length))]));
  return all.map((x) => {
    const shared = ask.filter((w) => x.words.has(w)).map((w) => weight.get(w)!);
    return { ...x, sure: Math.max(0, ...shared), score: shared.reduce((s, v) => s + v, 0) / (1 + x.hit.p.body.length / 900) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, max).map(({ section, hit, sure }) => ({ section, hit, sure }));
}
