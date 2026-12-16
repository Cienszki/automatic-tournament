'use client';

// Search over everything with an address (⌕, `/`, Ctrl+K): one field over the page, results in
// groups, keyboard first. A question about the rules gets the rules' own answer.

import { ArrowRight, BookOpen, CornerDownLeft, Search as SearchIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import { HeroIcon, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { pathOf, type Place } from '../../_shared/places';
import { ruleSlug, search, sections, type SearchItem } from '../../_shared/season/search';
import { answer, numbered } from '../../_shared/screens/TextScreens';

const QUESTION = /\?\s*$|^(czy|jak|ile|kiedy|co|kto|gdzie|dlaczego|czemu|ktory|która|który|jakie|jaki|jaka|mozna|można)\b/i;

function Picture({ item }: { item: SearchItem }) {
  if (item.heroId) return <HeroIcon heroId={item.heroId} size={28} className="rounded-sm" />;
  if (item.group === 'players') return <PlayerAvatar player={{ name: item.title, avatar: item.image }} size={28} />;
  if (item.group === 'teams' || item.group === 'matches') return <TeamCrest team={{ name: item.title, logoUrl: item.image ?? null, tag: null }} size={28} />;
  return <span className="w-7 h-7 shrink-0 grid place-items-center" style={{ color: 'var(--ink-muted)' }}><ArrowRight className="w-4 h-4" aria-hidden /></span>;
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const nav = useNav();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) { el.showModal(); setQuery(''); setActive(0); requestAnimationFrame(() => input.current?.focus()); }
    if (!open && el.open) el.close();
  }, [open]);

  const results = useMemo(() => (query.trim() ? search(season, query, 5) : []), [season, query]);
  const quick = useMemo(() => sections(season).filter((s) => s.place.kind !== 'start').slice(0, 9), [season]);
  const rules = useMemo(() => {
    const q = query.trim();
    if (q.length < 8 || !QUESTION.test(q) || !season.world.bundle.rules.length) return null;
    const [hit] = answer(season.world.bundle.rules, q, 1);
    if (!hit) return null;
    const n = season.world.bundle.rules.indexOf(hit.section) + 1;
    return { ...hit, n, number: numbered(hit.section, n).find((x) => x.p.id === hit.hit.p.id)?.number ?? '' };
  }, [season, query]);

  type Row = { key: string; place: Place; node: React.ReactNode };
  const rows: { label: string | null; items: Row[] }[] = useMemo(() => {
    const out: { label: string | null; items: Row[] }[] = [];
    if (rules) {
      out.push({ label: t('search.answer'), items: [{ key: 'answer', place: { kind: 'rules', section: ruleSlug(rules.section.title) }, node: (
        <span className="flex gap-3 min-w-0">
          <BookOpen className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'var(--mark)' }} aria-hidden />
          <span className="min-w-0">
            <span className="block font-semibold">{rules.section.title} <span className="font-normal tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('search.paragraph', { n: rules.number })}</span></span>
            <span className="block text-[13.5px] leading-snug line-clamp-3 mt-0.5" style={{ color: 'var(--ink)' }}>{rules.hit.p.body}</span>
          </span>
        </span>
      ) }] });
    }
    if (!query.trim()) {
      out.push({ label: t('search.quick'), items: quick.map((s) => ({ key: pathOf(s.place), place: s.place, node: <span className="flex items-center gap-3"><Picture item={{ id: '', group: 'sections', title: s.title, sub: '', place: s.place }} /><span className="font-semibold">{s.title}</span></span> })) });
    }
    for (const g of results) {
      out.push({ label: g.label, items: g.items.map((x) => ({ key: x.id, place: x.place, node: (
        <span className="flex items-center gap-3 min-w-0">
          <Picture item={x} />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold truncate">{x.title}</span>
            {x.sub && <span className="block text-[12.5px] truncate" style={{ color: 'var(--ink-muted)' }}>{x.sub}</span>}
          </span>
        </span>
      ) })) });
    }
    return out;
  }, [results, rules, quick, query, t]);
  const flat = rows.flatMap((g) => g.items);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const pick = (place: Place) => { onClose(); nav.go(place); };

  let i = -1;
  return (
    <dialog ref={dialog} aria-label={t('search.label')} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (flat.length ? (a + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length : 0)); }
        if (e.key === 'Enter' && flat[active]) { e.preventDefault(); pick(flat[active].place); }
      }}
      className="v9-search m-0 p-0 max-w-none max-h-none w-full h-full bg-transparent backdrop:bg-transparent">
      <div className="v9-search-panel mx-auto flex flex-col overflow-hidden" style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line-strong)' }}>
        <div className="flex items-center gap-3 px-4 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
          <SearchIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.label')}
            role="combobox" aria-expanded aria-controls="v9-results" aria-activedescendant={flat[active] ? `v9-r-${active}` : undefined}
            className="flex-1 min-w-0 h-14 bg-transparent text-[17px] outline-none placeholder:text-[color:var(--ink-muted)]" />
          <button type="button" onClick={onClose} aria-label={t('search.close')} className="w-9 h-9 -mr-1.5 inline-flex items-center justify-center rounded-full hover:bg-[var(--wash)]"><X className="w-4 h-4" aria-hidden /></button>
        </div>
        <div ref={list} id="v9-results" role="listbox" className="flex-1 min-h-0 overflow-y-auto nav-scroll py-2">
          {query.trim() && !flat.length && <p className="px-5 py-10 text-center" style={{ color: 'var(--ink-muted)' }}>{t('search.empty')}</p>}
          {rows.map((g) => (
            <div key={g.label ?? 'x'} className="pb-1">
              {g.label && <p className="px-5 pt-2.5 pb-1 text-[10.5px] uppercase tracking-[0.16em]" style={{ color: 'var(--ink-muted)' }}>{g.label}</p>}
              {g.items.map((x) => {
                i += 1;
                const n = i;
                return (
                  <a key={x.key} id={`v9-r-${n}`} data-i={n} role="option" aria-selected={n === active} href={nav.href(x.place)}
                    onPointerMove={() => setActive(n)} onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey) return; e.preventDefault(); pick(x.place); }}
                    className={cn('flex items-center gap-3 mx-2 px-3 py-2 text-[14.5px] rounded-[3px] outline-none', n === active && 'v9-active')}>
                    <span className="flex-1 min-w-0">{x.node}</span>
                    {n === active && <CornerDownLeft className="w-4 h-4 shrink-0 opacity-50" aria-hidden />}
                  </a>
                );
              })}
            </div>
          ))}
        </div>
        <div className="max-sm:hidden shrink-0 flex items-center gap-5 px-5 h-10 text-[12px]" style={{ borderTop: '1px solid var(--line)', color: 'var(--ink-muted)' }}>
          <span><kbd className="v9-kbd">↑</kbd> <kbd className="v9-kbd">↓</kbd> {t('search.keys')}</span>
          <span><kbd className="v9-kbd">Enter</kbd> {t('search.go')}</span>
          <span><kbd className="v9-kbd">Esc</kbd> {t('search.close')}</span>
        </div>
      </div>
    </dialog>
  );
}
