'use client';

// The keys of NAVIGATION.md section 5: `0` Start when the organizer has an inline logo (else `1`),
// then `1` to `n` the rail's places in order; `/` and Ctrl+K search; ← and → the neighbouring tab;
// Escape one level up (what the place's address goes up to); `?` lists the keys. Ignored while
// typing in a field, while a menu, a list or a window is open (the frame's keys belong to the page
// then: Escape closes what is open and nothing else), and when the page used the key itself. The keys
// that are a single character (`0` to `n`, `/`, `?`) can be switched off in the list, for a visitor who
// presses them by accident; it is remembered on this device. Search's foot opens the list as well.

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parentOf } from '../domain/places';
import { currentTab } from './FolderTabs';
import { useFrame } from './frame-context';
import { useFetchAhead } from './use-reach';

export const typing = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  return !!el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
};

/**
 * Something open that the keys belong to: a Radix menu, an open `<dialog>` (the match dialog, search,
 * the keys' sheet), or a real popup that says it is expanded (S12's round list, a combobox). An
 * expanded accordion is not a popup, and nothing inside a closed dialog counts.
 */
const OPEN = '[data-radix-popper-content-wrapper], dialog[open], [role="dialog"][data-state="open"], '
  + '[aria-haspopup][aria-expanded="true"], [role="combobox"][aria-expanded="true"]';
export const somethingOpen = (): boolean => [...document.querySelectorAll(OPEN)].some((el) => !el.closest('dialog:not([open])'));

/** A key's action; false when it had nothing to do, so the key keeps its own meaning (arrows scroll). */
export interface KeyEntry { keys: string; label: string; run: () => boolean | void }

function useEntries(): KeyEntry[] {
  const { model, here, href, go, tabs, beside, setSearchOpen } = useFrame();
  const ahead = useFetchAhead();
  const t = useTranslations('site');
  const step = useCallback((dir: -1 | 1): boolean => {
    if (beside) {
      const place = dir < 0 ? beside.prev : beside.next;
      if (place) go(href(place), { replace: beside.replace });
      return !!place;
    }
    const row = tabs?.[tabs.length - 1];
    if (!row) return false;
    const i = row.tabs.findIndex((x) => x.key === currentTab(row, here));
    const to = i >= 0 ? row.tabs[i + dir] : undefined;
    if (!to) return false;
    go(href(to.place));
    // Whoever goes through the tabs by the keys goes on.
    const beyond = row.tabs[i + 2 * dir];
    if (beyond) ahead(beyond.place);
    return true;
  }, [tabs, beside, here, go, href, ahead]);
  return useMemo(() => [
    ...(model.home.key === '0' ? [{ keys: '0', label: t('keys.start'), run: () => go(href(model.home.place)) }] : []),
    ...model.places.map((p) => ({ keys: p.key, label: t(`words.${p.name}`), run: () => go(href(p.place)) })),
    { keys: '/', label: t('keys.search'), run: () => setSearchOpen(true) },
    { keys: 'ArrowLeft', label: beside?.labels.prev ?? t('keys.prev'), run: () => step(-1) },
    { keys: 'ArrowRight', label: beside?.labels.next ?? t('keys.next'), run: () => step(1) },
    { keys: 'Escape', label: t('keys.up'), run: () => { const up = parentOf(here); if (up) go(href(up)); return !!up; } },
  ], [model, here, href, go, step, beside, setSearchOpen, t]);
}

const OFF_KEY = 'site-single-keys';
/** Whether single characters are keys here: on, until the visitor switches them off. */
function useSingleKeys(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  // A browser may refuse its storage: then the choice holds for the visit.
  useEffect(() => { try { setOn(window.localStorage.getItem(OFF_KEY) !== 'off'); } catch { /* on */ } }, []);
  const set = (next: boolean) => {
    setOn(next);
    try { if (next) window.localStorage.removeItem(OFF_KEY); else window.localStorage.setItem(OFF_KEY, 'off'); } catch { /* for the visit */ }
  };
  return [on, set];
}

const KEY_TEXT: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' };

/** Listens once for the frame's keys; `?` opens the sheet that lists them. */
export function FrameKeys() {
  const entries = useEntries();
  const { setSearchOpen, keysOpen: sheet, setKeysOpen: setSheet } = useFrame();
  const t = useTranslations('site');
  const latest = useRef(entries);
  latest.current = entries;
  const [single, setSingle] = useSingleKeys();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // What was open when the key went down, seen before the page's own handlers close it (a round
    // list that closes on Escape must not also send the visitor up a level).
    let open = false;
    const before = () => { open = somethingOpen(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || typing(e.target) || open) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (!single && e.key.length === 1) return;
      if (e.key === '?') { e.preventDefault(); setSheet(true); return; }
      const hit = latest.current.find((x) => x.keys === e.key);
      if (hit && hit.run() !== false) e.preventDefault();
    };
    window.addEventListener('keydown', before, true);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', before, true); window.removeEventListener('keydown', onKey); };
  }, [setSearchOpen, setSheet, single]);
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
          <li key={x.keys} data-off={!single && x.keys.length === 1 ? '' : undefined}><span>{x.label}</span><kbd>{KEY_TEXT[x.keys] ?? x.keys.toUpperCase()}</kbd></li>
        ))}
      </ul>
      <label className="site-keys-switch"><span>{t('keys.single')}</span><input type="checkbox" checked={single} onChange={(e) => setSingle(e.target.checked)} /></label>
    </dialog>
  );
}
