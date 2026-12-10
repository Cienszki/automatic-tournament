'use client';

// Typing anywhere turns the title into what you type; the answers stand under it in the same type,
// the first one lit. Enter takes the lit one, up and down move the light, Escape gives the title back.

import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { HeroIcon, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { pathOf, samePlace } from '../../_shared/places';
import { search, type SearchItem } from '../../_shared/season/search';
import type { Word } from './words';

interface Props {
  query: string | null;
  setQuery: (q: string | null) => void;
  input: React.RefObject<HTMLInputElement>;
  words: Word[];
  phone: boolean;
  height: number;
  choose: () => void;
}

export function SearchLayer({ query, setQuery, input, words, phone, height, choose }: Props) {
  const tt = useTranslations('v2');
  const season = useSeason();
  const nav = useNav();
  const [at, setAt] = useState(0);
  const open = query !== null;
  const items = useMemo(() => (query ? search(season, query, 5).flatMap((g) => g.items.map((item) => ({ item, group: g.label }))).slice(0, phone ? 7 : 9) : []), [season, query, phone]);
  const keyOf = (x: SearchItem) => words.find((w) => samePlace(w.place, x.place))?.key ?? `p:${pathOf(x.place)}`;
  const lit = Math.min(at, Math.max(0, items.length - 1));
  const big = phone ? 28 : Math.round(height * 0.56);

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setQuery(null); input.current?.blur(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((x) => Math.min(items.length - 1, x + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((x) => Math.max(0, x - 1)); }
    if (e.key === 'Enter' && items[lit]) { e.preventDefault(); choose(); nav.go(items[lit].item.place); input.current?.blur(); }
  };

  return (
    <div className={cn('fixed inset-0 z-[8] flex flex-col transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0 pointer-events-none')} aria-hidden={!open || undefined}
      style={{ background: 'color-mix(in srgb, var(--surface) 90%, transparent)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setQuery(null); }}>
      <div className={cn('shrink-0 flex items-center justify-center px-6', phone && 'order-2')} style={{ height: phone ? 72 : height }}>
        <input ref={input} value={query ?? ''} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onFocus={() => { if (query === null) setQuery(''); }} onKeyDown={onKey}
          aria-label={tt('searchLabel')} placeholder={tt('search')} spellCheck={false} autoComplete="off" tabIndex={open ? 0 : -1}
          className="w-full max-w-[min(1400px,90vw)] bg-transparent text-center outline-none font-logik-extended-bold uppercase placeholder:opacity-30"
          style={{ fontSize: big, lineHeight: 1.1, color: 'var(--ink-title)', caretColor: 'var(--accent)' }} />
      </div>
      <ol className={cn('min-h-0 overflow-y-auto nav-scroll mx-auto w-full max-w-[min(1400px,92vw)] px-4', phone ? 'order-1 flex-1 flex flex-col justify-end pb-2' : 'pt-2')} onMouseDown={(e) => { if (e.target === e.currentTarget) setQuery(null); }}>
        {query && !items.length && <li className="py-6 text-center text-lg" style={{ color: 'var(--ink-muted)' }}>{tt('nothing')}</li>}
        {items.map(({ item, group }, i) => (
          <li key={item.id}>
            <PlaceLink to={item.place} onClick={() => { choose(); input.current?.blur(); }} onMouseEnter={() => setAt(i)} tabIndex={-1}
              className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-4 py-2 outline-none" style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="grid place-items-center">{item.group === 'players' ? <PlayerAvatar player={{ name: item.title, avatar: item.image }} size={34} /> : item.heroId ? <HeroIcon heroId={item.heroId} size={34} /> : item.image !== undefined ? <TeamCrest team={{ name: item.title, logoUrl: item.image ?? null, tag: null }} size={34} /> : null}</span>
              <span className="min-w-0 truncate font-logik-extended-bold uppercase" style={{ fontSize: phone ? (i === 0 ? 24 : 18) : i === 0 ? 'clamp(26px,3.2vw,56px)' : 'clamp(18px,1.9vw,34px)', lineHeight: 1.1, color: i === lit ? 'var(--mark)' : 'var(--ink-title)' }}>
                <span data-w={keyOf(item)} data-on={open ? '' : undefined}>{item.title}</span>
              </span>
              <span className="text-right text-[13px] leading-tight" style={{ color: 'var(--ink-muted)' }}><span className="block">{group}</span>{item.sub && <span className="block truncate max-w-[30ch]">{item.sub}</span>}</span>
            </PlaceLink>
          </li>
        ))}
      </ol>
    </div>
  );
}
