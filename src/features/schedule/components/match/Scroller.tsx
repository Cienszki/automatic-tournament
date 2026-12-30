'use client';

// What a match's window scrolls in when it is too low for the match (a small laptop, a phone): it
// says that there is more below.

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Scroller({ children }: { children: ReactNode }) {
  const t = useTranslations('match');
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const look = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 24);
    look();
    el.addEventListener('scroll', look, { passive: true });
    const sizes = new ResizeObserver(look);
    sizes.observe(el);
    if (el.firstElementChild) sizes.observe(el.firstElementChild);
    return () => { el.removeEventListener('scroll', look); sizes.disconnect(); };
  }, []);
  const down = () => scroller.current?.scrollBy({ top: scroller.current.clientHeight * 0.7, behavior: 'smooth' });
  return (
    <div className="mx">
      <div ref={scroller} className="mx-scroll">{children}</div>
      <button type="button" tabIndex={-1} aria-hidden={!more} className="mx-more" data-on={more ? '' : undefined} data-tip={t('more')} onClick={down}><ChevronDown aria-hidden /></button>
    </div>
  );
}
