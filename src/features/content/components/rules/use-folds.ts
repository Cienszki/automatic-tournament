'use client';

// Which sections are open, which rule is lit, and going to either. A section nobody has touched is
// open on a computer and folded on a phone, where the folded sections are the contents (rules.css),
// so the HTML is the same for both. `?rule=2.7.2` names a rule; it is read in the browser, because
// the page itself is static.

import { useCallback, useEffect, useState, type RefObject } from 'react';
import { ruleAnchor, type RulebookSection } from '../../domain/rulebook';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

interface Options {
  root: RefObject<HTMLElement | null>;
  book: readonly RulebookSection[];
  /** The section of the address. */
  start?: RulebookSection;
  /** Called with the place of the section the visitor goes to. */
  onGo: (index: number) => void;
}

export function useFolds({ root, book, start, onGo }: Options) {
  const [folds, setFolds] = useState<Readonly<Record<string, boolean>>>(start ? { [start.id]: true } : {});
  // Whether a section nobody has touched is open: known once the page's style is there to measure.
  const [untouched, setUntouched] = useState<boolean>();
  const [lit, setLit] = useState<string | null>(null);
  const fold = useCallback((id: string, open: boolean) => setFolds((f) => ({ ...f, [id]: open })), []);

  const scrollTo = useCallback((id: string, block: ScrollLogicalPosition, jump: boolean) => {
    // Twice, so that a section that has just opened is measured.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = [...(root.current?.querySelectorAll('[id]') ?? [])].find((x) => x.id === id);
      el?.scrollIntoView({ block, behavior: jump || reducedMotion() ? 'instant' : 'smooth' });
    }));
  }, [root]);

  const openSection = useCallback((s: RulebookSection) => { onGo(book.indexOf(s)); fold(s.id, true); scrollTo(s.slug, 'start', false); }, [book, fold, onGo, scrollTo]);

  /** `address`: the rule goes into the address, unless it came from there. */
  const openRule = useCallback((number: string, address = true) => {
    const s = book.find((x) => x.rules.some((r) => r.number === number));
    if (!s) return;
    onGo(book.indexOf(s));
    fold(s.id, true);
    setLit(number);
    if (address) window.history.replaceState(null, '', `${window.location.pathname}?${new URLSearchParams({ rule: number }).toString()}`);
    scrollTo(ruleAnchor(number), 'center', !address);
  }, [book, fold, onGo, scrollTo]);

  // An address with a rule or a section opens it.
  useEffect(() => {
    const named = new URLSearchParams(window.location.search).get('rule');
    if (named) openRule(named, false);
    else if (start) { onGo(book.findIndex((s) => s.id === start.id)); scrollTo(start.slug, 'start', true); }
  }, [book, onGo, openRule, scrollTo, start]);

  useEffect(() => {
    const look = () => {
      const text = root.current?.querySelector('.rl-text');
      if (text) setUntouched(getComputedStyle(text).getPropertyValue('--untouched').trim() === 'open');
    };
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, [root]);

  // What is folded can still be found with the browser's own search, which then opens it.
  useEffect(() => {
    const all = [...root.current?.querySelectorAll<HTMLElement>('[data-rules]') ?? []];
    if (!('onbeforematch' in document.documentElement)) return;
    const found = (e: Event) => fold((e.currentTarget as HTMLElement).dataset.rules!, true);
    for (const el of all) {
      const open = folds[el.dataset.rules!] ?? untouched;
      if (open === false) el.setAttribute('hidden', 'until-found'); else el.removeAttribute('hidden');
      el.addEventListener('beforematch', found);
    }
    return () => { for (const el of all) el.removeEventListener('beforematch', found); };
  }, [root, folds, untouched, fold]);

  /** Undefined in the HTML, which is the same for a computer and a phone. */
  const isOpen = (id: string): boolean | undefined => folds[id] ?? untouched;

  return { folds, isOpen, fold, lit, openSection, openRule };
}
