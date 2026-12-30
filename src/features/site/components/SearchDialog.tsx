'use client';

// Search (NAVIGATION.md section 5): one field over the page, results grouped, keyboard first, Polish
// letters optional. Ported from the prototype's `v9-klasyka/Search.tsx`. Loaded the first time search
// opens, with the tournament's index (/api/v1/search, cached per tournament); before any word is
// typed it lists the places as shortcuts, which the page knows without the index. A failed load is
// tried again each time search opens; a typo leads to the closest names.

import { ArrowRight, CornerDownLeft, Search as SearchIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { teamLogoSource } from '@/ui/image-copies';
import { ResizedImage } from '@/ui/resized-image';
import { samePlace } from '../domain/places';
import { nearest, search, type SearchIndex, type SearchItem } from '../domain/search';
import { useFrame } from './frame-context';
import { useLayer } from './layers';

/** The index, asked for once per tournament and kept while the frame is mounted. */
const loaded = new Map<string, Promise<SearchIndex>>();
function loadIndex(tournamentId: string): Promise<SearchIndex> {
  let p = loaded.get(tournamentId);
  if (!p) {
    p = fetch(`/api/v1/search?tournamentId=${encodeURIComponent(tournamentId)}`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SearchIndex>;
    });
    p.catch(() => loaded.delete(tournamentId));
    loaded.set(tournamentId, p);
  }
  return p;
}

function Picture({ item }: { item: SearchItem }) {
  if (item.image) {
    return <ResizedImage source={teamLogoSource(item.image)} alt="" width={28} height={28} decoding="async" className="site-search-pic" />;
  }
  return <span className="site-search-pic site-search-pic-empty"><ArrowRight className="h-4 w-4" aria-hidden /></span>;
}

interface Group { group: string; label: string; items: SearchItem[] }

function Results({ groups, active, setActive, pick }: { groups: Group[]; active: number; setActive: (i: number) => void; pick: (item: SearchItem) => void }) {
  const { href } = useFrame();
  let n = -1;
  return (
    <>
      {groups.map((g) => (
        <div key={g.group} role="group" aria-labelledby={`site-g-${g.group}`} className="pb-1">
          <p id={`site-g-${g.group}`} className="site-search-group">{g.label}</p>
          {g.items.map((item) => {
            n += 1;
            const i = n;
            return (
              <a key={`${g.group}:${i}`} id={`site-r-${i}`} data-i={i} role="option" aria-selected={i === active} href={href(item.place)}
                onPointerMove={() => setActive(i)} onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); pick(item); }}
                className="site-search-row" data-active={i === active ? '' : undefined}>
                <Picture item={item} />
                <span className="min-w-0 flex-1">
                  <b className="site-search-title">{item.title}</b>
                  {item.sub && <small className="site-search-sub">{item.sub}</small>}
                </span>
                {i === active && <CornerDownLeft className="h-4 w-4 shrink-0 opacity-50" aria-hidden />}
              </a>
            );
          })}
        </div>
      ))}
    </>
  );
}

/** The places as shortcuts, but the one the visitor is at: the rail's at once, then the other pages the index knows. */
function useShortcuts(index: SearchIndex | null): SearchItem[] {
  const t = useTranslations('site');
  const { model, here } = useFrame();
  return useMemo(() => {
    const own = model.places.map((p): SearchItem => ({ group: 'sections', title: t(`words.${p.name}`), sub: '', place: p.place }));
    const more = (index?.items ?? []).filter((i) => i.group === 'sections' && !own.some((o) => o.title === i.title || samePlace(o.place, i.place)));
    return [...own, ...more].filter((i) => i.place.kind !== here.kind).slice(0, 9);
  }, [index, model, here, t]);
}

/** The tournament's index, asked for when search opens, again after a failure; `retry` asks at once. */
function useIndex() {
  const { data: { tournamentId }, searchOpen } = useFrame();
  const [held, setHeld] = useState<{ tournamentId: string; index: SearchIndex } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const index = held?.tournamentId === tournamentId ? held.index : null;
  const wanted = searchOpen && !index;
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    setFailed(false);
    loadIndex(tournamentId).then((i) => { if (here) setHeld({ tournamentId, index: i }); }, () => { if (here) setFailed(true); });
    return () => { here = false; };
  }, [wanted, tournamentId, attempt]);
  return { index, failed, retry: () => setAttempt((n) => n + 1) };
}

export default function SearchDialog() {
  const t = useTranslations('site');
  const { data, href, go, searchOpen, setSearchOpen, setKeysOpen } = useFrame();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { index, failed, retry } = useIndex();
  const shortcuts = useShortcuts(index);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const close = () => setSearchOpen(false);
  useLayer(searchOpen, close);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (searchOpen && !el.open) { el.showModal?.(); setQuery(''); setActive(0); requestAnimationFrame(() => input.current?.focus()); }
    if (!searchOpen && el.open) el.close();
  }, [searchOpen]);

  const typed = query.trim() !== '';
  const groups = useMemo((): Group[] => {
    if (!typed) return [{ group: 'quick', label: t('search.quick'), items: shortcuts }];
    if (!index) return [];
    const found = search(index, query, 5);
    if (found.length) return found.map((g) => ({ ...g, label: t(`search.groups.${g.group}`) }));
    const near = nearest(index, query);
    return near.length ? [{ group: 'near', label: t('search.near'), items: near }] : [];
  }, [index, query, typed, shortcuts, t]);
  const flat = groups.flatMap((g) => g.items);
  // What a screen reader hears as it changes; the eye sees it in the list.
  const status = () => {
    if (failed) return t('search.failed');
    if (!index) return t('search.loading');
    if (!typed) return '';
    if (!flat.length) return t('search.empty');
    return groups[0].group === 'near' ? `${t('search.empty')}. ${t('search.near')}: ${flat.map((i) => i.title).join(', ')}` : t('search.found', { n: flat.length });
  };
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);
  const pick = (item: SearchItem) => { close(); go(href(item.place)); };
  const showKeys = () => { close(); setKeysOpen(true); };

  return (
    <dialog ref={dialog} aria-label={t('search.label')} onClose={close} onClick={(e) => { if (e.target === dialog.current) close(); }} className="site-search" data-light={data.light ? '' : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (flat.length ? (a + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length : 0)); }
        // The buttons keep their own Enter.
        if (e.target !== input.current) return;
        if (e.key === 'Enter' && flat[active]) { e.preventDefault(); pick(flat[active]); }
        if (e.key === '?' && !query) { e.preventDefault(); showKeys(); }
      }}>
      <div className="site-search-panel">
        <div className="site-search-field">
          <SearchIcon className="h-5 w-5 shrink-0 opacity-70" aria-hidden />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.label')}
            role="combobox" aria-expanded={searchOpen} aria-controls="site-results" aria-activedescendant={flat[active] ? `site-r-${active}` : undefined} />
          <button type="button" onClick={close} aria-label={t('search.close')} className="site-search-x"><X className="h-4 w-4" aria-hidden /></button>
        </div>
        {searchOpen && !index && !failed && <span aria-hidden className="site-search-wait"><span /></span>}
        <p role="status" className="sr-only">{searchOpen ? status() : ''}</p>
        <div ref={list} className="site-search-list">
          {failed && <div className="site-search-empty">{t('search.failed')}<button type="button" onClick={() => { retry(); input.current?.focus(); }} className="site-search-retry">{t('search.retry')}</button></div>}
          {index && typed && !flat.length && <p className="site-search-empty">{t('search.empty')}</p>}
          <div id="site-results" role="listbox" aria-label={t('search.label')}><Results groups={groups} active={active} setActive={setActive} pick={pick} /></div>
        </div>
        <div className="site-search-keys">
          <span><kbd>↑</kbd> <kbd>↓</kbd> {t('search.keys')}</span>
          <span><kbd>Enter</kbd> {t('search.go')}</span>
          <span><kbd>Esc</kbd> {t('search.close')}</span>
          <button type="button" onClick={showKeys} className="site-search-help"><kbd>?</kbd> {t('keys.title')}</button>
        </div>
      </div>
    </dialog>
  );
}
