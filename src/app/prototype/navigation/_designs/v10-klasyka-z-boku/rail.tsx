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

import { CalendarClock, LogIn, PenLine, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
