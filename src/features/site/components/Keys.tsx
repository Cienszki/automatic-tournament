'use client';

// The keys of NAVIGATION.md section 5: `0` Start when the organizer has an inline logo (else `1`),
// then `1` to `n` the rail's places in order; `/` and Ctrl+K search; ← and → the neighbouring tab;
// Escape one level up (what the place's address goes up to); `?` lists the keys. Ignored while
// typing in a field, and Escape is left alone when a menu or a window used it first.

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parentOf } from '../domain/places';
import { currentTab } from './FolderTabs';
import { useFrame } from './frame-context';

export const typing = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  return !!el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
};

/** Something open that Escape belongs to: a menu, a dialog. */
const somethingOpen = () => !!document.querySelector('[data-radix-popper-content-wrapper], dialog[open], [role="dialog"][data-state="open"]');

export interface KeyEntry { keys: string; label: string; run: () => void }

function useEntries(): KeyEntry[] {
  const { model, here, href, go, tabs, setSearchOpen } = useFrame();
  const t = useTranslations('site');
  const step = useCallback((dir: -1 | 1) => {
    const row = tabs?.[tabs.length - 1];
    if (!row) return;
    const i = row.tabs.findIndex((x) => x.key === currentTab(row, here));
    const to = i >= 0 ? row.tabs[i + dir] : undefined;
    if (to) go(href(to.place));
  }, [tabs, here, go, href]);
  return useMemo(() => [
    ...(model.home.key === '0' ? [{ keys: '0', label: t('keys.start'), run: () => go(href(model.home.place)) }] : []),
    ...model.places.map((p) => ({ keys: p.key, label: t(`words.${p.id}`), run: () => go(href(p.place)) })),
    { keys: '/', label: t('keys.search'), run: () => setSearchOpen(true) },
    { keys: 'ArrowLeft', label: t('keys.prev'), run: () => step(-1) },
    { keys: 'ArrowRight', label: t('keys.next'), run: () => step(1) },
    { keys: 'Escape', label: t('keys.up'), run: () => { const up = parentOf(here); if (up) go(href(up)); } },
  ], [model, here, href, go, step, setSearchOpen, t]);
}

const KEY_TEXT: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' };

/** Listens once for the frame's keys; `?` opens the sheet that lists them. */
export function FrameKeys() {
  const entries = useEntries();
  const { setSearchOpen } = useFrame();
  const t = useTranslations('site');
  const latest = useRef(entries);
  latest.current = entries;
  const [sheet, setSheet] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || typing(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen((o) => !o); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === '?') { e.preventDefault(); setSheet((o) => !o); return; }
      if (e.key === 'Escape' && somethingOpen()) return;
      const hit = latest.current.find((x) => x.keys === e.key);
      if (hit) { e.preventDefault(); hit.run(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (sheet && !el.open) el.showModal?.();
    if (!sheet && el.open) el.close();
  }, [sheet]);
  const shown = [...entries, { keys: '?', label: t('keys.help') }];
  return (
    <dialog ref={dialog} className="site-keys" aria-label={t('keys.title')} onClose={() => setSheet(false)}
      onClick={(e) => { if (e.target === dialog.current) setSheet(false); }}>
      <h2 className="site-keys-title">{t('keys.title')}</h2>
      <ul>
        {shown.map((x) => (
          <li key={x.keys}><span>{x.label}</span><kbd>{KEY_TEXT[x.keys] ?? x.keys.toUpperCase()}</kbd></li>
        ))}
      </ul>
    </dialog>
  );
}
