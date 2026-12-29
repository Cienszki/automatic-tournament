'use client';

// Which sections are open, which rule is lit, and going to either. A section nobody has touched is
// open on a computer and folded on a phone, where the folded sections are the contents (rules.css),
// so the HTML is the same for both. `?rule=2.7.2` names a rule; it is read in the browser, because
// the page itself is static.

import { useCallback, useEffect, useState, type RefObject } from 'react';
import { ruleAnchor, type RulebookSection } from '../../domain/rulebook';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

export function useFolds(root: RefObject<HTMLElement | null>, book: readonly RulebookSection[], start?: RulebookSection) {
  const [folds, setFolds] = useState<Readonly<Record<string, boolean>>>(start ? { [start.id]: true } : {});
  const [lit, setLit] = useState<string | null>(null);
  const fold = useCallback((id: string, open: boolean) => setFolds((f) => ({ ...f, [id]: open })), []);

  const scrollTo = useCallback((id: string, block: ScrollLogicalPosition, jump: boolean) => {
    // Twice, so that a section that has just opened is measured.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = [...(root.current?.querySelectorAll('[id]') ?? [])].find((x) => x.id === id);
      el?.scrollIntoView({ block, behavior: jump || reducedMotion() ? 'instant' : 'smooth' });
    }));
  }, [root]);

  const openSection = useCallback((s: RulebookSection, jump = false) => { fold(s.id, true); scrollTo(s.slug, 'start', jump); }, [fold, scrollTo]);

  /** `address`: the rule goes into the address, unless it came from there. */
  const openRule = useCallback((number: string, address = true) => {
    const s = book.find((x) => x.rules.some((r) => r.number === number));
    if (!s) return;
    fold(s.id, true);
    setLit(number);
    if (address) window.history.replaceState(null, '', `${window.location.pathname}?${new URLSearchParams({ rule: number }).toString()}`);
    scrollTo(ruleAnchor(number), 'center', !address);
  }, [book, fold, scrollTo]);

  // An address with a rule or a section opens it.
  useEffect(() => {
    const named = new URLSearchParams(window.location.search).get('rule');
    if (named) openRule(named, false);
    else if (start) scrollTo(start.slug, 'start', true);
  }, [openRule, scrollTo, start]);

  return { folds, fold, lit, openSection, openRule };
}
