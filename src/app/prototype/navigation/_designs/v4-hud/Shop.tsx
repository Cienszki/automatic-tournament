'use client';

// The shop: the 23 stats pages as items in their categories, with a search, as the game's shop
// panel on the right. Hovering an item shows what it is in the strip at the bottom.

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { samePlace } from '../../_shared/places';
import { statsPages } from '../../_shared/season/resolve';
import { fold } from '../../_shared/season/slugs';
import { t as shared } from '../../_shared/text';
import { DARK } from './Hud';
import { ITEM, itemIcon } from './icons';

/* eslint-disable @next/next/no-img-element -- the game's own art */

const GROUPS = ['main', 'play', 'players', 'teams', 'heroes', 'records'];

export function Shop({ open, onClose, phone }: { open: boolean; onClose: () => void; phone?: boolean }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const nav = useNav();
  const [query, setQuery] = useState('');
  const [hover, setHover] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const pages = useMemo(() => statsPages(season), [season]);
  const q = fold(query.trim());
  const shown = q ? pages.filter((p) => fold(`${p.title} ${p.blurb}`).includes(q)) : pages;
  useEffect(() => { if (open) { setQuery(''); const f = requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); return () => cancelAnimationFrame(f); } }, [open]);
  const info = pages.find((p) => p.id === hover);
  return (
    <aside ref={(el) => { if (el) el.inert = !open; }} aria-label={t('shop.title')} aria-hidden={!open}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } }}
      className={cn('hud-shop fixed z-[25] flex flex-col', phone ? 'inset-x-0 bottom-0 top-[8dvh]' : 'right-3 top-3 w-[400px]', open ? 'hud-shop-open' : 'hud-shop-closed')}
      style={{ ...DARK, bottom: phone ? 0 : 'calc(var(--hud-h) * var(--hud-z) + 12px)' }}>
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        <svg viewBox="0 0 20 20" aria-hidden className="w-5 h-5 shrink-0"><circle cx="10" cy="10" r="8" fill="#f2cf5b" stroke="#8a6a12" strokeWidth="1.5" /><circle cx="10" cy="10" r="4" fill="none" stroke="#8a6a12" strokeWidth="1.2" /></svg>
        <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('shop.find')} aria-label={t('shop.find')}
          onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) nav.go(shown[0].place); }}
          className="flex-1 min-w-0 h-9 px-3 text-[14px] outline-none focus-visible:ring-2 ring-[#e7c35a]" style={{ background: '#08080b', color: '#fff', boxShadow: 'inset 0 1px 3px rgba(0,0,0,.8), 0 0 0 1px rgba(255,255,255,.12)' }} />
        <button type="button" onClick={onClose} aria-label={t('shop.close')} className="hud-press grid place-items-center w-9 h-9"><X className="w-5 h-5" aria-hidden /></button>
      </div>
      <nav className="flex flex-wrap gap-x-3 gap-y-1 px-3 pb-2 text-[13px] font-semibold">
        {[{ to: { kind: 'stats' } as const, l: t('shop.overview') }, { to: { kind: 'stats-advanced' } as const, l: t('shop.advanced') }, { to: { kind: 'prep' } as const, l: t('shop.prep') }].map((x) => (
          <PlaceLink key={x.l} to={x.to} className="hover:underline underline-offset-4 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e7c35a]" style={{ color: samePlace(nav.place, x.to) ? '#e7c35a' : '#f1eee8' }}>{x.l}</PlaceLink>
        ))}
      </nav>
      <div className="flex-1 min-h-0 overflow-y-auto nav-scroll px-3 pb-3">
        {GROUPS.map((g) => {
          const list = shown.filter((p) => p.group === g);
          if (!list.length) return null;
          return (
            <section key={g} className="mt-2">
              <h3 className="text-[12px] font-bold mb-1.5" style={{ color: '#e7c35a' }}>{t(`groups.${g}`)}</h3>
              <ul className="grid grid-cols-4 gap-1.5">
                {list.map((p) => {
                  const here = samePlace(nav.place, p.place);
                  return (
                    <li key={p.id}>
                      <PlaceLink to={p.place} onMouseEnter={() => setHover(p.id)} onFocus={() => setHover(p.id)} title={p.title}
                        className="hud-press group block outline-none focus-visible:ring-2 ring-[#e7c35a]">
                        <span className={cn('hud-slot block aspect-[88/64] overflow-hidden', here && 'hud-here')}><img src={itemIcon(ITEM[p.id] ?? 'gem')} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-110" /></span>
                        <span className="mt-0.5 block text-center text-[11px] leading-tight line-clamp-2" style={{ color: here ? '#e7c35a' : 'rgba(241,238,232,.8)' }}>{p.title}</span>
                      </PlaceLink>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!shown.length && <p className="py-8 text-center text-[14px]" style={{ color: 'var(--ink-muted)' }}>{shared('search.empty')}</p>}
      </div>
      <div className="min-h-[64px] px-3 py-2 text-[13px]" style={{ borderTop: '1px solid rgba(255,255,255,.12)', background: '#0b0b0f' }}>
        {info ? <><p className="font-logik-extended-bold text-[14px]">{info.title}</p><p style={{ color: 'var(--ink-muted)' }}>{info.blurb}</p></> : null}
      </div>
    </aside>
  );
}
