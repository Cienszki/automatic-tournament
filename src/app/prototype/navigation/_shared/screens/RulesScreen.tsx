'use client';

// The rulebook to read on a computer: its sections at the left, the text at a comfortable size in the
// middle, and the questions about it at the right, where the answer stays beside the rule it cites.
// Sections fold; the organizer's commentary opens from a mark after the rule; a rule's number is its
// address (`?rule=2.7.2`), and so is every "pkt. 2.4" in the text. On a phone the sections come folded,
// so the page starts as its own table of contents.

import { ChevronDown, MessageSquareText } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RuleText } from '@/components/rules/RuleText';
import { useSeason } from '../context';
import { useNav, useReducedMotion } from '../nav';
import { Empty } from '../pieces/basics';
import { useSocialLinks } from '../pieces/links';
import { numbered, type Numbered } from '../season/rules';
import { ruleSlug } from '../season/search';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { RulesAsk } from './RulesAsk';
import { Screen, type ScreenProps } from './Screen';
import './rules.css';

/** "pkt. 2.4" in a rule's text becomes a link to that rule. */
const linked = (body: string, known: ReadonlySet<string>) => body.replace(/(pkt\.? )(\d+(?:\.\d+)+)/g, (all, word: string, n: string) => (known.has(n) ? `${word}[${n}](#rule-${n})` : all));

const Rule = React.memo(function Rule({ r, known, open, onNote, onNumber, lit, href }: { r: Numbered; known: ReadonlySet<string>; open: boolean; onNote: (id: string) => void; onNumber: (n: string) => void; lit: boolean; href: string }) {
  const note = r.p.commentary;
  return (
    <div id={`rule-${r.number}`} className="rl-rule" data-depth={Math.min(2, r.depth)} data-lit={lit ? '' : undefined}>
      <a href={href} className="rl-n" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onNumber(r.number); }}>{r.number}</a>
      <div className="min-w-0">
        <div className="rl-body" data-note={note ? '' : undefined}>
          <RuleText content={linked(r.p.body, known)} linkColor="var(--ink-heading)" />
          {note && <button type="button" className="rl-mark" aria-expanded={open} aria-label={t('rules.commentary')} title={t('rules.commentary')} onClick={() => onNote(r.p.id)}><MessageSquareText aria-hidden /></button>}
        </div>
        {note && open && <RuleText content={linked(note, known)} linkColor="var(--ink-heading)" className="rl-note-text nav-in" />}
      </div>
    </div>
  );
});

/** With a section in the address: the same rulebook, open at that section. */
export function RulesScreen({ section: id, ...props }: ScreenProps & { section?: string }) {
  const nav = useNav();
  const { bundle } = useSeason().world;
  const reduced = useReducedMotion();
  const discord = useSocialLinks().find((l) => l.key === 'discord');
  const sections = useMemo(() => bundle.rules.map((s, i) => ({ id: s.id, slug: ruleSlug(s.title), title: s.title, n: i + 1, rules: numbered(s, i + 1) })), [bundle.rules]);
  const known = useMemo(() => new Set(sections.flatMap((s) => s.rules.map((r) => r.number))), [sections]);
  // Not in the map: open on a computer, folded on a phone (rules.css).
  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<ReadonlySet<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const lit = nav.query('rule');
  const at = id ? sections.find((s) => s.slug === id || s.id === id) : undefined;
  const isOpen = (sid: string) => folds[sid] ?? null;

  const scrollTo = useCallback((sel: string, block: ScrollLogicalPosition, jump = false) => {
    // Twice, so that a section that has just opened is measured.
    requestAnimationFrame(() => requestAnimationFrame(() => root.current?.querySelector(sel)?.scrollIntoView({ block, behavior: reduced || jump ? 'instant' : 'smooth' })));
  }, [reduced]);
  const openRule = useCallback((n: string, move = true) => {
    const s = sections.find((x) => String(x.n) === n.split('.')[0]);
    if (!s) return;
    setFolds((f) => ({ ...f, [s.id]: true }));
    if (move) nav.setQuery({ rule: n });
    scrollTo(`[id="rule-${n}"]`, 'center', !move);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, nav.setQuery, scrollTo]);
  const latest = useRef(openRule);
  latest.current = openRule;
  const onNumber = useCallback((n: string) => latest.current(n), []);
  const onNote = useCallback((pid: string) => setNotes((x) => { const y = new Set(x); if (!y.delete(pid)) y.add(pid); return y; }), []);

  // An address with a section or a rule opens it.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (lit && known.has(lit)) openRule(lit, false);
      else if (at) { setFolds((f) => ({ ...f, [at.id]: true })); scrollTo(`[id="${at.slug}"]`, 'start', true); }
    }, 60);
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // The section being read is lit in the contents.
  const [reading, setReading] = useState(0);
  useEffect(() => {
    let frame = 0;
    const on = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
      const heads = [...(root.current?.querySelectorAll('[data-section]') ?? [])];
      const line = window.innerHeight * 0.3;
      const i = heads.findIndex((h) => h.getBoundingClientRect().top > line);
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      setReading(end ? heads.length - 1 : Math.max(0, (i < 0 ? heads.length : i) - 1));
    }); };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, [sections]);

  if (id && !at) return <NotFoundScreen {...props} />;
  if (!sections.length) {
    return <Screen {...props} heading={t('places.rules')}><Empty>{discord ? <a href={discord.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t('rules.onDiscord')}</a> : t('rules.none')}</Empty></Screen>;
  }
  const address = (n?: string, s?: string) => nav.href({ kind: 'rules', section: s }, n ? { query: { rule: n } } : undefined);
  return (
    <Screen {...props} heading={t('places.rules')} scroll={false} fit={false}>
      <div ref={root} className="rl" onClick={(e) => {
        const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#rule-"]');
        if (a) { e.preventDefault(); openRule(a.getAttribute('href')!.slice(6)); }
      }}>
        <nav className="rl-contents nav-scroll" aria-label={t('places.rules')}>
          <ol>
            {sections.map((s, i) => (
              <li key={s.id}><a href={address(undefined, s.slug)} data-on={i === reading ? '' : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setFolds((f) => ({ ...f, [s.id]: true })); scrollTo(`[id="${s.slug}"]`, 'start'); }}><span>{s.n}</span>{s.title}</a></li>
            ))}
          </ol>
        </nav>
        <div className="rl-text">
          {sections.map((s) => {
            const open = isOpen(s.id);
            return (
              <section key={s.id} id={s.slug} data-section className="rl-section" data-open={open === null ? undefined : String(open)}>
                <h2>
                  <button type="button" className="font-logik-extended-bold" onClick={(e) => {
                    const shown = (e.currentTarget.closest('section')!.lastElementChild as HTMLElement).offsetHeight > 0;
                    setFolds((f) => ({ ...f, [s.id]: !shown }));
                  }}><span className="rl-n">{s.n}</span><span className="flex-1 min-w-0 text-left">{s.title}</span><ChevronDown aria-hidden className="rl-chevron w-5 h-5 shrink-0" /></button>
                </h2>
                <div className="rl-rules">
                  {s.rules.map((r) => <Rule key={r.p.id} r={r} known={known} open={notes.has(r.p.id)} onNote={onNote} onNumber={onNumber} lit={lit === r.number} href={address(r.number)} />)}
                </div>
              </section>
            );
          })}
        </div>
        <aside className="rl-side"><RulesAsk onRule={onNumber} /></aside>
      </div>
    </Screen>
  );
}
