// The questions "ask the rules" offers before the first one: only those the rulebook speaks about,
// found by the stems of the words an answer would use. Their wording is in the message catalogue.

import { excerpt, type RulebookSection } from './rulebook';

const TOPICS = {
  late: /spóźni|\blate\b/i,
  standin: /stand[- ]?in|rezerw|substitut/i,
  disconnect: /rozłącz|disconnect/i,
  lan: /^(?=.*\bLAN\b)(?=.*(?:awans|advanc))/is,
  advance: /awans|advanc/i,
} as const;

export type ExampleQuestion = keyof typeof TOPICS;
export const EXAMPLE_QUESTIONS = Object.keys(TOPICS) as ExampleQuestion[];

const SHOWN = 4;

export function exampleQuestions(book: readonly RulebookSection[]): ExampleQuestion[] {
  const text = book.flatMap((s) => [s.title, ...s.rules.map((r) => excerpt(r.body))]);
  return EXAMPLE_QUESTIONS.filter((key) => text.some((x) => TOPICS[key].test(x)))
    // One question about who goes through, the more telling one.
    .filter((key, _, all) => key !== 'advance' || !all.includes('lan'))
    .slice(0, SHOWN);
}
