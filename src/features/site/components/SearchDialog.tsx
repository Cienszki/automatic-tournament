'use client';

// Search (NAVIGATION.md section 5): one field over the page, results grouped, keyboard first, Polish
// letters optional. Ported from the prototype's `v9-klasyka/Search.tsx`. Loaded the first time search
// opens, with the tournament's index (/api/v1/search, cached per tournament); before any word is
// typed it lists the places as shortcuts.

import { ArrowRight, CornerDownLeft, Search as SearchIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { teamLogoSource } from '@/ui/image-copies';
import { ResizedImage } from '@/ui/resized-image';
import { search, type SearchIndex, type SearchItem } from '../domain/search';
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

interface Row { key: string; item: SearchItem }

interface Group { group: string; label: string; items: SearchItem[] }

function Results({ groups, active, setActive, pick }: { groups: Group[]; active: number; setActive: (i: number) => void; pick: (item: SearchItem) => void }) {
  const { href } = useFrame();
  let n = -1;
  return (
    <>
      {groups.map((g) => (
        <div key={g.group} className="pb-1">
          <p className="site-search-group">{g.label}</p>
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

export default function SearchDialog() {
  const t = useTranslations('site');
  const { data, href, go, searchOpen, setSearchOpen } = useFrame();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const close = () => setSearchOpen(false);
  useLayer(searchOpen, close);

  useEffect(() => {
    loadIndex(data.tournamentId).then(setIndex, () => setFailed(true));
  }, [data.tournamentId]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (searchOpen && !el.open) { el.showModal?.(); setQuery(''); setActive(0); requestAnimationFrame(() => input.current?.focus()); }
    if (!searchOpen && el.open) el.close();
  }, [searchOpen]);

  const groups = useMemo(() => {
    if (!index) return [];
    if (!query.trim()) return [{ group: 'sections' as const, label: t('search.quick'), items: index.items.filter((i) => i.group === 'sections').slice(0, 9) }];
    return search(index, query, 5).map((g) => ({ ...g, label: t(`search.groups.${g.group}`) }));
  }, [index, query, t]);
  const flat: Row[] = groups.flatMap((g) => g.items.map((item, i) => ({ key: `${g.group}:${i}:${item.title}`, item })));
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);
  const pick = (item: SearchItem) => { close(); go(href(item.place)); };

  return (
    <dialog ref={dialog} aria-label={t('search.label')} onClose={close} onClick={(e) => { if (e.target === dialog.current) close(); }} className="site-search" data-light={data.light ? '' : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (flat.length ? (a + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length : 0)); }
        if (e.key === 'Enter' && flat[active]) { e.preventDefault(); pick(flat[active].item); }
      }}>
      <div className="site-search-panel">
        <div className="site-search-field">
          <SearchIcon className="h-5 w-5 shrink-0 opacity-70" aria-hidden />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.label')}
            role="combobox" aria-expanded={searchOpen} aria-controls="site-results" aria-activedescendant={flat[active] ? `site-r-${active}` : undefined} />
          <button type="button" onClick={close} aria-label={t('search.close')} className="site-search-x"><X className="h-4 w-4" aria-hidden /></button>
        </div>
        <div ref={list} id="site-results" role="listbox" className="site-search-list">
          {failed && <p className="site-search-empty">{t('search.failed')}</p>}
          {index && query.trim() && !flat.length && <p className="site-search-empty">{t('search.empty')}</p>}
          <Results groups={groups} active={active} setActive={setActive} pick={pick} />
        </div>
        <div className="site-search-keys">
          <span><kbd>↑</kbd> <kbd>↓</kbd> {t('search.keys')}</span>
          <span><kbd>Enter</kbd> {t('search.go')}</span>
          <span><kbd>Esc</kbd> {t('search.close')}</span>
        </div>
      </div>
    </dialog>
  );
}
