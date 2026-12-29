// The rulebook as the page reads it: sections with an address of their own, every rule with the
// number visitors and the assistant call it by. The numbers come from one function shared with the
// assistant's route (src/lib/rules-numbering.ts): a section's number is the one the organizer gave
// it, a rule's is its place among its neighbours, whatever their stored order numbers are.

import { numberRules, sortRuleSections, type RuleSection } from '@/lib/rules-numbering';
import { markdownToPlainText } from '@/lib/rules-markdown';
import { slugify, uniqueSlug } from '@/platform/text';

export interface RulebookRow {
  id: string;
  title: string;
  position: number;
  paragraphs: { id: string; parentId: string | null; position: number; body: string; commentary: string | null }[];
}

export interface Rule {
  id: string;
  /** "2.7" or "2.7.2". */
  number: string;
  /** 1 for a rule under another. */
  depth: 0 | 1;
  /** Markdown, with every "pkt. 2.4" that names a rule of this book made a link to it. */
  body: string;
  commentary: string | null;
}

export interface RulebookSection {
  id: string;
  /** Its word in the address: `/rules/<slug>`. */
  slug: string;
  number: number;
  title: string;
  rules: Rule[];
}

/** The anchor of a rule: what a link in the text and the assistant's sources point at. */
export const ruleAnchor = (number: string): string => `rule-${number}`;

/** Titles of old rulebooks carry their number ("3. Kary"); the page writes it once, beside them. */
const bareTitle = (title: string): string => title.replace(/^\s*\d+\.\s+/, '').trim();

const REFERENCE = /(pkt\.?\s)(\d+(?:\.\d+)+)/g;

/** "pkt. 2.4" becomes a link to rule 2.4, where there is one. Text already inside a link is left alone. */
function linked(body: string, known: ReadonlySet<string>): string {
  return body.replace(REFERENCE, (all: string, word: string, n: string, at: number) => {
    const inLink = /\[[^\]]*$/.test(body.slice(0, at)) || body.slice(at + all.length).startsWith('](');
    return known.has(n) && !inLink ? `${word}[${n}](#${ruleAnchor(n)})` : all;
  });
}

export function buildRulebook(rows: readonly RulebookRow[]): RulebookSection[] {
  const sections: RuleSection[] = sortRuleSections(rows.map((s) => ({
    id: s.id, title: s.title, order: s.position,
    paragraphs: s.paragraphs.map((p) => ({ id: p.id, content: p.body, commentary: p.commentary ?? undefined, order: p.position, parentId: p.parentId ?? undefined })),
  })));
  const numbers = numberRules(sections);
  const known = new Set(numbers.map((r) => r.ref));
  const taken = new Set<string>();
  return sections.map((s) => {
    const title = bareTitle(s.title);
    return {
      id: s.id, number: s.order, title, slug: uniqueSlug(slugify(title) || `section-${s.order}`, taken),
      rules: numbers.filter((r) => r.sectionId === s.id).map((r) => ({
        id: r.paragraphId, number: r.ref, depth: r.isSubParagraph ? 1 : 0,
        body: linked(r.content, known), commentary: r.commentary?.trim() ? linked(r.commentary, known) : null,
      })),
    };
  });
}

/** The section an address names, by its word or its id; undefined when the rulebook has none such. */
export const sectionOf = (book: readonly RulebookSection[], word: string): RulebookSection | undefined =>
  book.find((s) => s.slug === word) ?? book.find((s) => s.id === word);

/** A rule in one line of plain text, for the assistant's list of sources: a link is its words, without its address. */
export const excerpt = (body: string): string => markdownToPlainText(body.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')).replace(/\s+/g, ' ').trim();
