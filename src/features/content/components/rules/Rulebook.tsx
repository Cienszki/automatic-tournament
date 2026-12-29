'use client';

// The rulebook to read on a computer: its sections at the left, the text at a comfortable size in the
// middle, and the questions about it at the right, where the answer stays beside the rule it cites.
// Sections fold; a rule's number is its address, and so is every "pkt. 2.4" in the text. On a phone
// the sections come folded, so the page starts as its own contents.

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { useFrame } from '@/features/site/frame';
import type { ExampleQuestion } from '../../domain/examples';
import { ruleAnchor, type RulebookSection } from '../../domain/rulebook';
import { newWindow, Rule } from './Rule';
import { RulesAsk } from './RulesAsk';
import { useFolds } from './use-folds';
import { useReading } from './use-reading';

interface Props {
  book: RulebookSection[];
  /** The section the address opens (`/rules/<slug>`). */
  sectionId?: string;
  examples: ExampleQuestion[];
  discord: string | null;
}

export function Rulebook({ book, sectionId, examples, discord }: Props) {
  const t = useTranslations('rulesPage');
  const { href } = useFrame();
  const root = useRef<HTMLDivElement>(null);
  const [start] = useState(() => book.find((s) => s.id === sectionId));
  const [notes, setNotes] = useState<ReadonlySet<string>>(new Set());
  const { folds, fold, lit, openSection, openRule } = useFolds(root, book, start);
  const reading = useReading(root);
  const onNote = useCallback((id: string) => setNotes((x) => { const y = new Set(x); if (!y.delete(id)) y.add(id); return y; }), []);
  const all = href({ kind: 'rules' });

  /** "pkt. 2.4" in a text goes to that rule. */
  const onText = (e: MouseEvent) => {
    const to = (e.target as Element).closest('a')?.getAttribute('href');
    if (!to?.startsWith(`#${ruleAnchor('')}`) || newWindow(e)) return;
    e.preventDefault();
    openRule(to.slice(ruleAnchor('').length + 1));
  };
  const toggle = (e: MouseEvent<HTMLButtonElement>, s: RulebookSection) => {
    const rules = e.currentTarget.closest('section')?.querySelector<HTMLElement>('.rl-rules');
    fold(s.id, !(folds[s.id] ?? (rules?.offsetHeight ?? 0) > 0));
  };
  return (
    <div ref={root} className="rl">
      <nav className="rl-contents" aria-label={t('title')}>
        <ol>
          {book.map((s, i) => (
            <li key={s.id}>
              <a href={href({ kind: 'rules', section: s.slug })} data-site-own="" data-on={i === reading ? '' : undefined}
                onClick={(e) => { if (!newWindow(e)) { e.preventDefault(); openSection(s); } }}><span>{s.number}</span>{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="rl-text" onClick={onText}>
        {book.map((s) => (
          <section key={s.id} id={s.slug} data-section="" className="rl-section" data-open={folds[s.id]}>
            <h2>
              <button type="button" className="font-logik-extended-bold" aria-expanded={folds[s.id]} onClick={(e) => toggle(e, s)}>
                <span className="rl-n">{s.number}</span><span className="min-w-0 flex-1 text-left">{s.title}</span><ChevronDown aria-hidden className="rl-chevron h-5 w-5 shrink-0" />
              </button>
            </h2>
            <div className="rl-rules">
              {s.rules.map((r) => (
                <Rule key={r.id} rule={r} href={`${all}?rule=${r.number}`} lit={lit === r.number} open={notes.has(r.id)} onNumber={openRule} onNote={onNote} />
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside className="rl-side"><RulesAsk book={book} examples={examples} discord={discord} onRule={openRule} /></aside>
    </div>
  );
}
