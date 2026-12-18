'use client';

// The rail that side navigations 13 to 22 share (WP-74). The owner's rules for it (CLASSIC.md,
// "Round 4"):
//   - every row is a fixed slot (40 x 40 px, 12 px from the left edge) and a word after it. The slot
//     never moves: folded, open and every frame in between, nothing is centred or laid out again;
//     a variant shows or hides only the words (opacity, a slide, a turn), never moves an icon;
//   - it opens at once (no wait), any motion is 120 ms at most, and it closes 120 ms after the
//     pointer leaves, to forgive a slip;
//   - no panel, no divider: the icons and words stand on the page itself;
//   - only the logo (Start), search, the places, the live element and the account: whatever the page
//     shows itself (rounds, teams, stages, stats categories) is not here.
// Each slot carries `data-rail-icon` with its id, so a script can check that it stays put.

import { CalendarClock, LogIn, PenLine, Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { usePersona } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { LiveDot } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import type { NavEntry, NavigationModel } from '../v9-klasyka';
import { Account, LiveContent, LiveList, livePlace } from '../v9-klasyka/Header';
import { Panel, usePopover } from '../v9-klasyka/Popover';
import { PlaceIcon } from './parts';

/** Open on the pointer at once; close a moment after it leaves. Focus inside opens it too. */
export function useRailOpen(closeDelay = 120) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const onPointerEnter = useCallback(() => { window.clearTimeout(timer.current); setOpen(true); }, []);
  const onPointerLeave = useCallback(() => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(false), closeDelay); }, [closeDelay]);
  const onFocus = useCallback(() => { window.clearTimeout(timer.current); setOpen(true); }, []);
  const onBlur = useCallback((e: React.FocusEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }, []);
  return { open, setOpen, handlers: { onPointerEnter, onPointerLeave, onFocus, onBlur } };
}

/** True from `query` on (a media query), false before the first effect. */
export function useWide(query: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const q = window.matchMedia(query);
    const set = () => setOn(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, [query]);
  return on;
}

/**
 * The logo row: the tournament's own mark in the slot (the organizer's only when the tournament has
 * none), which turns into the inline logo from the same left point. `morph`: when the rail is open
 * ('open') or when the pointer is on the mark itself ('hover').
 */
export function RailMark({ model, morph = 'open', after }: { model: NavigationModel; morph?: 'open' | 'hover'; after?: React.ReactNode }) {
  const t = useTranslations('v9');
  const { theme } = useTournament();
  return (
    <div className="v10r-markrow">
      <PlaceLink to={model.home.place} aria-label={t('words.start')} aria-current={model.home.current ? 'page' : undefined} className="v10r-mark" data-morph={morph}>
        <span className="v10r-slot" data-rail-icon="start">
          <span className="v10r-mark-small">
            {theme.logoUrl ? <TournamentLogo kind="main" className="w-full h-full" /> : <TournamentLogo kind="organizer" height={34} />}
          </span>
        </span>
        <span className="v10r-mark-wide"><TournamentLogo height={26} className="max-w-[170px]" /></span>
      </PlaceLink>
      {after}
    </div>
  );
}

/** The search row: the magnifier in its slot, "Szukaj" and its key after it. */
export function RailSearch({ model, i }: { model: NavigationModel; i?: number }) {
  const t = useTranslations('v9');
  return (
    <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10r-row" style={i !== undefined ? { ['--i' as string]: i } : undefined} data-item="">
      <span className="v10r-slot" data-rail-icon="search"><Search className="w-[18px] h-[18px]" aria-hidden /></span>
      <span className="v10r-word">{t('side.search')}<kbd className="v10r-key">/</kbd></span>
    </button>
  );
}

/**
 * A place: its icon (or what `slot` draws) in the slot, its word (or `word`) after it. Every row
 * carries `data-item`: in a rail of single items (15, 16, 17, 20) its word shows on its own hover;
 * `keep` shows it always (20: the current place).
 */
export function RailPlace({ entry, i, slot, word, keep }: { entry: NavEntry; i?: number; slot?: React.ReactNode; word?: React.ReactNode; keep?: boolean }) {
  return (
    <PlaceLink to={entry.place} aria-current={entry.current ? 'page' : undefined} aria-label={entry.label} className="v10r-row v10r-place"
      data-item={keep ? undefined : ''} data-keep={keep ? '' : undefined} style={i !== undefined ? { ['--i' as string]: i } : undefined}>
      <span className="v10r-slot" data-rail-icon={entry.id}>{slot ?? <PlaceIcon entry={entry} size={20} />}</span>
      <span className="v10r-word" aria-hidden>{word ?? entry.label}</span>
    </PlaceLink>
  );
}

/** The live element: a mark in the slot (live, the next match, registration), its words after it. */
export function RailLive({ model, i }: { model: NavigationModel; i?: number }) {
  const t = useTranslations('v9');
  const pop = usePopover();
  const live = model.live;
  if (!live) return null;
  const mark = live.kind === 'live' || live.kind === 'lives' ? <LiveDot className="!w-2.5 !h-2.5" /> : live.kind === 'next' ? <CalendarClock className="w-[18px] h-[18px]" aria-hidden /> : <PenLine className="w-[18px] h-[18px]" aria-hidden />;
  const inside = (
    <>
      <span className="v10r-slot" data-rail-icon="live">{mark}</span>
      <span className="v10r-word v10r-live-word"><LiveContent live={live} compact /></span>
    </>
  );
  const style = i !== undefined ? { ['--i' as string]: i } : undefined;
  const to = livePlace(live);
  if (to) return <PlaceLink to={to} className="v10r-row" style={style} data-item="" title={live.kind === 'live' ? t('live.open') : undefined}>{inside}</PlaceLink>;
  return (
    <div ref={pop.box} className="relative" style={style}>
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle} className="v10r-row w-full" data-item="">{inside}</button>
      {pop.open && live.kind === 'lives' && <Panel align="beside" aria-label={t('live.list')} className="w-[min(420px,calc(100vw-24px))]"><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}

/** The account: the avatar (or, for a guest, the way in) in the slot, the name after it. */
export function RailAccount({ model, i }: { model: NavigationModel; i?: number }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  const style = i !== undefined ? { ['--i' as string]: i } : undefined;
  if (persona.key === 'guest') {
    return (
      <PlaceLink to={{ kind: 'signin' }} className="v10r-row" style={style} data-item="" aria-label={t('account.signIn')}>
        <span className="v10r-slot" data-rail-icon="account"><span className="v10r-ring"><LogIn className="w-4 h-4" aria-hidden /></span></span>
        <span className="v10r-word" aria-hidden>{t('account.signIn')}</span>
      </PlaceLink>
    );
  }
  return (
    <div className="v10r-row v10r-acc" style={style} data-item="">
      <span className="v10r-slot" data-rail-icon="account"><Account align="beside" /></span>
      <span className="v10r-word" aria-hidden>{model.account.name}</span>
    </div>
  );
}

/** The places a rail lists: the logo is always Start, so never the word "Start" as well. */
export const railPlaces = (model: NavigationModel): NavEntry[] => model.places.filter((p) => p.id !== 'start');

/** The shortest start of each word that tells it from the others ("Te", "Ta", "D"). */
export function initialsOf(labels: string[]): string[] {
  return labels.map((label) => {
    for (let n = 1; n <= label.length; n++) {
      const head = label.slice(0, n).toLowerCase();
      if (labels.every((x) => x === label || !x.toLowerCase().startsWith(head))) return label.slice(0, n);
    }
    return label;
  });
}

/**
 * The whole rail: the logo, search, the places, the live element and the account at the bottom.
 * `open` shows every word; `items` makes each row show its word on its own hover instead (how: the
 * variant's CSS class); `center` stands the places in the middle of the window (21).
 */
export function Rail({ model, open, className, center, pin, items, keep, slot, word, rootRef, style, ...handlers }: {
  model: NavigationModel; open: boolean; className?: string; center?: boolean; pin?: React.ReactNode;
  items?: boolean; keep?: (p: NavEntry) => boolean;
  slot?: (p: NavEntry, i: number) => React.ReactNode; word?: (p: NavEntry, i: number) => React.ReactNode;
  rootRef?: React.Ref<HTMLDivElement>; style?: React.CSSProperties;
} & Partial<ReturnType<typeof useRailOpen>['handlers']>) {
  const t = useTranslations('v9');
  const places = railPlaces(model);
  const n = places.length + 4;
  return (
    <nav aria-label={t('phone.tabs')} className="relative h-full">
      <div ref={rootRef} className={cn('v10r', items && 'v10r-items', className)} data-open={open ? '' : undefined} style={{ ['--n' as string]: n, ...style }} {...handlers}>
        <RailMark model={model} morph={items ? 'hover' : 'open'} after={pin} />
        <RailSearch model={model} i={1} />
        <div className={cn('v10r-places', center && 'v10r-center')}>
          {places.map((p, k) => <RailPlace key={p.id} entry={p} i={k + 2} slot={slot?.(p, k)} word={word?.(p, k)} keep={keep?.(p)} />)}
        </div>
        <div className="v10r-bottom">
          <RailLive model={model} i={n - 2} />
          <RailAccount model={model} i={n - 1} />
        </div>
      </div>
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------
// Round 5 (WP-75): the rail of 23 to 33, built on 15 "Pojedyncza" and the owner's corrections:
//   - 24 px icons in 48 px slots, 12 px from the left edge, in a 72 px column;
//   - the words in the type of 18 "Inicjały" (a variant may give them its own);
//   - Start: folded, the organizer's logo (a trophy when the organizer has none); open, the
//     tournament's inline logo (its name in the 18 type when it has none). The opened logo is part
//     of the link, so the whole of it can be clicked;
//   - no live element; search at the bottom, above the account; nothing at the top but Start.
// Every row is `data-row`, its slot `data-rail-icon`; a word is `.v10r5-word` around `.v10r5-text`.

/** Start: the organizer's logo (or a trophy) folded; the inline logo (or the name) on hover. */
export function Rail5Start({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const { theme, tournament } = useTournament();
  return (
    <div className="v10r5-markrow">
      <PlaceLink to={model.home.place} aria-label={t('words.start')} aria-current={model.home.current ? 'page' : undefined} className="v10r5-start">
        <span className="v10r-slot" data-rail-icon="start">
          <span className="v10r5-glyph v10r5-startmark">
            {theme.organizerLogoUrl ? <TournamentLogo kind="organizer" height={36} /> : <Trophy className="w-6 h-6" aria-hidden />}
          </span>
        </span>
        <span className="v10r5-startwide">
          {theme.inlineLogoUrl ? <TournamentLogo height={30} className="max-w-[280px]" /> : <span className="v10r5-name">{tournament?.name}</span>}
        </span>
      </PlaceLink>
    </div>
  );
}

type WordOf = (label: string) => React.ReactNode;

function Word5({ label, word }: { label: string; word?: WordOf }) {
  return <span className="v10r5-word" aria-hidden><span className="v10r5-text">{word ? word(label) : label}</span></span>;
}

function Place5({ entry, word }: { entry: NavEntry; word?: WordOf }) {
  return (
    <PlaceLink to={entry.place} aria-current={entry.current ? 'page' : undefined} aria-label={entry.label} className="v10r-row v10r-place v10r5-row" data-row="">
      <span className="v10r-slot" data-rail-icon={entry.id}><span className="v10r5-glyph"><PlaceIcon entry={entry} size={24} /></span></span>
      <Word5 label={entry.label} word={word} />
    </PlaceLink>
  );
}

function Search5({ model, word }: { model: NavigationModel; word?: WordOf }) {
  const t = useTranslations('v9');
  return (
    <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10r-row v10r5-row" data-row="">
      <span className="v10r-slot" data-rail-icon="search"><span className="v10r5-glyph"><Search className="w-6 h-6" aria-hidden /></span></span>
      <Word5 label={t('side.search')} word={word} />
    </button>
  );
}

function Account5({ model, word }: { model: NavigationModel; word?: WordOf }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  if (persona.key === 'guest') {
    return (
      <PlaceLink to={{ kind: 'signin' }} className="v10r-row v10r5-row" data-row="" aria-label={t('account.signIn')}>
        <span className="v10r-slot" data-rail-icon="account"><span className="v10r5-glyph v10r-ring v10r5-ring"><LogIn className="w-5 h-5" aria-hidden /></span></span>
        <Word5 label={t('account.signIn')} word={word} />
      </PlaceLink>
    );
  }
  return (
    <div className="v10r-row v10r5-row v10r5-acc" data-row="">
      <span className="v10r-slot" data-rail-icon="account"><Account align="beside" /></span>
      <Word5 label={model.account.name ?? ''} word={word} />
    </div>
  );
}

/**
 * 29 to 33: the words of the hovered row's neighbours show too. On the pointer, each row gets
 * `data-d` (how many rows from the hovered one, 0 to 3, "far" beyond), `--sd` (the same, signed:
 * negative above) and `--p` (closeness to the pointer itself, 1 on it, 0 from `reach` rows away);
 * the rail gets `data-focus` and `--fy` (the pointer's height in it). Written straight to the
 * elements, once a frame, so nothing renders again. Start keeps its own behaviour.
 */
function useFocusFalloff(root: React.RefObject<HTMLDivElement | null>, reach: number | undefined) {
  useEffect(() => {
    const el = root.current;
    if (!el || reach === undefined) return;
    let raf = 0;
    let timer = 0;
    let y = 0;
    const rows = () => Array.from(el.querySelectorAll<HTMLElement>('.v10r5-row[data-row]'));
    const clear = () => {
      delete el.dataset.focus;
      for (const r of rows()) { delete r.dataset.d; r.style.removeProperty('--p'); r.style.removeProperty('--sd'); }
    };
    const paint = () => {
      raf = 0;
      const list = rows();
      const centres = list.map((r) => { const s = (r.querySelector('[data-rail-icon]') ?? r).getBoundingClientRect(); return s.top + s.height / 2; });
      const pitch = list.length > 1 ? Math.abs(centres[1] - centres[0]) || 54 : 54;
      let h = -1;
      centres.forEach((c, i) => { if (Math.abs(c - y) <= pitch * 0.75 && (h < 0 || Math.abs(c - y) < Math.abs(centres[h] - y))) h = i; });
      if (h < 0) { clear(); return; }
      el.dataset.focus = '';
      const box = el.getBoundingClientRect();
      const zoom = el.offsetHeight ? box.height / el.offsetHeight : 1; // the large-window zoom of v9's column
      el.style.setProperty('--fy', `${((centres[h] - box.top) / zoom).toFixed(1)}px`);
      list.forEach((r, i) => {
        const steps = Math.round((centres[i] - centres[h]) / pitch);
        r.dataset.d = Math.abs(steps) > 3 ? 'far' : String(Math.abs(steps));
        r.style.setProperty('--sd', String(Math.max(-3, Math.min(3, steps))));
        r.style.setProperty('--p', Math.max(0, 1 - Math.abs(centres[i] - y) / (pitch * reach)).toFixed(3));
      });
    };
    const move = (e: PointerEvent) => { window.clearTimeout(timer); y = e.clientY; if (!raf) raf = requestAnimationFrame(paint); };
    const leave = () => { window.clearTimeout(timer); timer = window.setTimeout(clear, 120); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); window.clearTimeout(timer); };
  }, [root, reach]);
}

/**
 * The current page's mark at the screen's edge (owner, round 6): one accent bar beside the current
 * place's icon that slides to the new place when the page changes, so the eye follows the move. It
 * sits where it is at once on the first paint, and hides on a page that is no place of the rail.
 */
function useEdgeMark(root: React.RefObject<HTMLDivElement | null>, edge: React.RefObject<HTMLSpanElement | null>, here: unknown) {
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = root.current;
    const bar = edge.current;
    if (!el || !bar) return;
    const row = el.querySelector<HTMLElement>('.v10r5-places .v10r-place[aria-current="page"]');
    const slot = row?.querySelector<HTMLElement>('.v10r-slot');
    if (!row || !slot) { bar.style.opacity = '0'; return; }
    if (!placed.current) bar.style.transition = 'none';
    bar.style.translate = `0 ${row.offsetTop + slot.offsetTop + 12}px`;
    bar.style.opacity = '1';
    if (!placed.current) { placed.current = true; requestAnimationFrame(() => { bar.style.transition = ''; }); }
  }, [root, edge, here]);
}

/**
 * The rail of round 5.`className` chooses the variant's look (rail.css, "Round 5"); `word` draws a
 * word another way (letters one by one, a decoding text); `reach` turns on the neighbours' words
 * (29 to 33): how many rows away a word still shows.
 */
export function Rail5({ model, className, word, reach }: { model: NavigationModel; className?: string; word?: WordOf; reach?: number }) {
  const t = useTranslations('v9');
  const root = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  useFocusFalloff(root, reach);
  useEdgeMark(root, edge, model.here);
  return (
    <nav aria-label={t('phone.tabs')} className="relative h-full">
      <div ref={root} className={cn('v10r v10r5', className)}>
        <span ref={edge} aria-hidden className="v10r5-edge" />
        <Rail5Start model={model} />
        <div className="v10r5-places">
          {railPlaces(model).map((p) => <Place5 key={p.id} entry={p} word={word} />)}
        </div>
        <div className="v10r-bottom">
          <Search5 model={model} word={word} />
          <Account5 model={model} word={word} />
        </div>
      </div>
    </nav>
  );
}

/** 25: the word as letters, each with its place (`--k`) for a stagger. */
export const lettersOf: WordOf = (label) => Array.from(label).map((ch, k) => (
  <span key={k} className="v10r5-ch" style={{ ['--k' as string]: k }}>{ch === ' ' ? ' ' : ch}</span>
));

const SCRAMBLE = 'ABCDEFGHIJKLMNOPRSTUWXYZ0123456789#%&<>/\\=+';

/** 28: a word that decodes from random signs, left to right, in 150 ms whenever its row is entered. */
export function Scramble({ text, ms = 150 }: { text: string; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const row = el?.closest<HTMLElement>('[data-row]');
    if (!el || !row) return;
    el.textContent = text;
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return; }
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const fixed = Math.floor(k * (text.length + 2)) - 2;
        el.textContent = Array.from(text).map((ch, i) => (ch === ' ' || i < fixed ? ch : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)])).join('');
        if (k < 1) raf = requestAnimationFrame(tick); else el.textContent = text;
      };
      raf = requestAnimationFrame(tick);
    };
    row.addEventListener('pointerenter', run);
    row.addEventListener('focusin', run);
    return () => { cancelAnimationFrame(raf); row.removeEventListener('pointerenter', run); row.removeEventListener('focusin', run); };
  }, [text, ms]);
  return <span ref={ref} className="v10r5-scramble" />;
}
