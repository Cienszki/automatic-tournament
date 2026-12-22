'use client';

// What the phone's navigations (WP-89) share: their places, a bottom sheet that a finger drags down
// to close, the live state as a target, the logo, search and the account as 44 px targets, and a
// hook that tells the frame how tall a bar is, so pages and sheets leave it room.

import { LogIn, Sparkles, Target, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, usePersona, useSeason } from '../../../_shared/context';
import { PlaceLink, useNav, useReducedMotion } from '../../../_shared/nav';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../../_shared/pieces/basics';
import { useLiveGame } from '../../../_shared/pieces/matches';
import { TournamentLogo } from '../../../_shared/pieces/links';
import { pathOf, type Place } from '../../../_shared/places';
import { SignInButtons } from '../../../_shared/screens/AccountScreens';
import type { SeasonMatch } from '../../../_shared/season/season';
import { words as timeWords } from '../../../_shared/season/time';
import type { NavigationModel } from '../../v9-klasyka';
import { AccountMenuItems, Dot, livePlace, LiveContent, LiveList, type LiveState } from '../../v9-klasyka/Header';
import { ICONS } from '../../v9-klasyka/navigation';
import { phoneCurrent, phonePlace, phoneWords, type PhoneWord } from './model';
import './phone.css';

// -- The places ------------------------------------------------------------------------------------

export interface PhonePlace { id: PhoneWord; label: string; Icon: LucideIcon; place: Place; current: boolean; dot: boolean }

const PHONE_ICONS: Record<PhoneWord, LucideIcon> = { ...ICONS, pickem: Target, fantasy: Sparkles };

/** Every place this visitor has on the phone, in order, with where each opens now and whether it is here. */
export function usePhonePlaces(model: NavigationModel): { places: PhonePlace[]; current: PhoneWord | null } {
  const season = useSeason();
  const t = useTranslations('phone');
  return useMemo(() => {
    const current = phoneCurrent(model.here, model.current);
    const rail = new Map(model.places.map((p) => [p.id as PhoneWord, p]));
    const words = phoneWords(model.places.map((p) => p.id), { pickem: season.has.pickem, fantasy: season.has.fantasy });
    const places = words.map((id): PhonePlace => ({
      id, label: t(`words.${id}`), Icon: PHONE_ICONS[id], place: phonePlace(id, rail.get(id)?.place),
      current: id === current, dot: !!rail.get(id)?.dot,
    }));
    return { places, current };
  }, [model, season.has.pickem, season.has.fantasy, t]);
}

/** A place's icon: filled in the accent colour when it is the current place (as in the rail), with its dot. */
export function Glyph({ entry, size = 22, className }: { entry: Pick<PhonePlace, 'Icon' | 'dot'>; size?: number; className?: string }) {
  return (
    <span className={cn('v9p-glyph relative shrink-0 inline-grid place-items-center', className)}>
      <entry.Icon style={{ width: size, height: size }} aria-hidden />
      {entry.dot && <Dot className="absolute -top-1 -right-1.5" />}
    </span>
  );
}

/** The places as rows of a sheet (56 px each), the current one marked by an accent edge. */
export function PlaceRows({ places, onPick }: { places: PhonePlace[]; onPick?: () => void }) {
  return (
    <ul className="v9p-rows">
      {places.map((p) => (
        <li key={p.id}>
          <PlaceLink to={p.place} onClick={onPick} aria-current={p.current ? 'page' : undefined} className="v9p-row">
            <Glyph entry={p} />
            <span className="flex-1 min-w-0 truncate">{p.label}</span>
          </PlaceLink>
        </li>
      ))}
    </ul>
  );
}

// -- The bars' size ------------------------------------------------------------------------------

/**
 * Writes a bar's height into the frame's `--v9-head` or `--v9-bottom` while the bar is shown, so the
 * page, its boxed screens and the sheets leave it room. phone.css gives the first paint's value.
 */
export function useBarSize(ref: React.RefObject<HTMLElement | null>, name: '--v9-head' | '--v9-bottom') {
  useLayoutEffect(() => {
    const el = ref.current;
    const frame = el?.closest<HTMLElement>('.v9');
    if (!el || !frame) return;
    const set = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) frame.style.setProperty(name, `${Math.round(h)}px`);
      else frame.style.removeProperty(name);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); frame.style.removeProperty(name); };
  }, [ref, name]);
}

// -- The bottom sheet ----------------------------------------------------------------------------

/** The open sheets, the newest last: Escape closes only the one on top. */
const openSheets: symbol[] = [];

/** How far a finger must move before a sheet follows it (px); less stays a tap. */
const SLOP = 6;

/**
 * A sheet from the bottom edge over a scrim. A finger drags it down to close it: by its grip (44 px
 * at the top, with the head), or from its body when the body is scrolled to its top; otherwise the
 * body scrolls. The mouse drags it by the grip (the whole screen for `full`). The scrim and Escape
 * close it too, and any move to another place (a link in it, the browser's Back, a key) closes it
 * because the place changed.
 */
export function Sheet({ label, onClose, children, className, head, full = false }: {
  label: string; onClose: () => void; children: React.ReactNode; className?: string;
  /** Drawn at the top, in the grip; dragging it drags the sheet. */
  head?: React.ReactNode;
  /** The whole screen. */
  full?: boolean;
}) {
  const t = useTranslations('phone');
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const close = useCallback(() => { if (reduced) onClose(); else setClosing(true); }, [reduced, onClose]);
  const closeRef = useRef(close);
  closeRef.current = close;
  // Any move to another place closes the sheet at once.
  const at = pathOf(useNav().place);
  const opened = useRef(at);
  const closeNow = useRef(onClose);
  closeNow.current = onClose;
  useEffect(() => { if (at !== opened.current) closeNow.current(); }, [at]);

  useEffect(() => {
    const root = document.documentElement;
    const before = document.activeElement as HTMLElement | null;
    const me = Symbol('sheet');
    openSheets.push(me);
    root.classList.add('v9-locked');
    panel.current?.focus({ preventScroll: true });
    // Escape closes the sheet on top, before the frame's own Escape (which goes up a level) hears it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || openSheets[openSheets.length - 1] !== me) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      openSheets.splice(openSheets.indexOf(me), 1);
      if (!openSheets.length) root.classList.remove('v9-locked');
      window.removeEventListener('keydown', onKey, true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // The drag. A finger uses touch events, so a body that can scroll still can: the sheet takes the
  // gesture (preventDefault on a non-passive touchmove) only when it moves down from the grip, or from
  // a body already at its top. The mouse uses pointer events on the grip.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    type Drag = { y: number; x: number; dy: number; t: number; on: boolean; may: boolean; decided: boolean };
    let d: Drag | null = null;
    const follow = (dy: number) => { el.style.transform = `translateY(${dy}px)`; };
    const finish = () => {
      const g = d;
      d = null;
      setDragging(false);
      if (!g?.on) return;
      const fast = g.dy > 30 && g.dy / Math.max(1, performance.now() - g.t) > 0.6;
      el.style.transform = '';
      if (g.dy > 90 || fast) { el.style.setProperty('--v9p-from', `${g.dy}px`); closeRef.current(); }
    };
    const begin = (x: number, y: number, target: EventTarget | null) => {
      const inGrip = target instanceof Element && !!target.closest('.v9p-grip');
      const top = (body.current?.scrollTop ?? 0) <= 0;
      d = { x, y, dy: 0, t: performance.now(), on: false, may: inGrip || top, decided: false };
    };
    const move = (x: number, y: number): boolean => {
      if (!d || !d.may) return false;
      const dy = y - d.y;
      const dx = x - d.x;
      if (!d.on) {
        if (!d.decided && (Math.abs(dy) >= SLOP || Math.abs(dx) >= SLOP)) {
          d.decided = true;
          if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) { d.may = false; return false; }
        }
        if (dy < SLOP) return dy > 0;
        d.on = true;
        setDragging(true);
      }
      d.dy = Math.max(0, dy);
      follow(d.dy);
      return true;
    };
    const touchStart = (e: TouchEvent) => { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target); else d = null; };
    const touchMove = (e: TouchEvent) => { if (d && move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); };
    const mouseDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (!full && !(e.target instanceof Element && e.target.closest('.v9p-grip'))) return;
      begin(e.clientX, e.clientY, e.target);
      const mm = (m: PointerEvent) => { move(m.clientX, m.clientY); };
      const mu = () => { window.removeEventListener('pointermove', mm); window.removeEventListener('pointerup', mu); finish(); };
      window.addEventListener('pointermove', mm);
      window.addEventListener('pointerup', mu);
    };
    el.addEventListener('touchstart', touchStart, { passive: true });
    el.addEventListener('touchmove', touchMove, { passive: false });
    el.addEventListener('touchend', finish);
    el.addEventListener('touchcancel', finish);
    el.addEventListener('pointerdown', mouseDown);
    return () => {
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', finish);
      el.removeEventListener('touchcancel', finish);
      el.removeEventListener('pointerdown', mouseDown);
    };
  }, [full]);

  return (
    <div className="v9p-sheet-wrap">
      <button type="button" tabIndex={-1} aria-label={t('close')} onClick={close} className={cn('v9p-scrim', closing && 'v9p-scrim-out')} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        className={cn('v9p-sheet', full && 'v9p-sheet-full', closing && 'v9p-sheet-out', dragging && 'v9p-dragging', className)}
        onAnimationEnd={(e) => { if (closing && e.target === panel.current) onClose(); }}>
        <div className="v9p-grip">
          <span aria-hidden className="v9p-handle" />
          {head}
        </div>
        <div ref={body} className="v9p-sheet-body">{children}</div>
      </div>
    </div>
  );
}

// -- The live state ------------------------------------------------------------------------------

const score = (m: SeasonMatch) => `${m.scoreA ?? 0}:${m.scoreB ?? 0}`;

/** The live state in a few marks: one live match as its crests and score; else the frame's own words. */
function LiveMarks({ live }: { live: Exclude<LiveState, null> }) {
  const season = useSeason();
  if (live.kind !== 'live') return <LiveContent live={live} />;
  return (
    <>
      <LiveDot />
      <TeamCrest team={season.team(live.match.a)} size={20} />
      <span className="font-logik-extended-bold tabular-nums text-[14px]" style={{ color: 'var(--ink-heading)' }}>{score(live.match)}</span>
      <TeamCrest team={season.team(live.match.b)} size={20} />
    </>
  );
}

/** The live state written out on one line: the live match with both names, its game; or the frame's words. */
function LiveLine({ live }: { live: Exclude<LiveState, null> }) {
  const season = useSeason();
  const t = useTranslations('phone');
  const m = live.kind === 'live' ? live.match : null;
  const game = useLiveGame(m ?? undefined);
  if (!m) return <LiveContent live={live} />;
  const a = season.team(m.a);
  const b = season.team(m.b);
  return (
    <>
      <LiveDot />
      <span className="font-bold uppercase tracking-[0.1em] text-[11px] shrink-0" style={{ color: 'var(--live)' }}>{t('live.now')}{game ? ` · ${t('live.game', { n: game.number })}` : ''}</span>
      <span className="ml-auto min-w-0 flex items-center gap-2 justify-end">
        <span className="min-w-0 truncate font-semibold text-right">{a?.tag || a?.name}</span>
        <TeamCrest team={a} size={20} />
        <span className="font-logik-extended-bold tabular-nums text-[14px] shrink-0" style={{ color: 'var(--ink-heading)' }}>{score(m)}</span>
        <TeamCrest team={b} size={20} />
        <span className="min-w-0 truncate font-semibold">{b?.tag || b?.name}</span>
      </span>
    </>
  );
}

/**
 * The live state as a target: a link to the live match (or the next one, or the sign-up), or for
 * several live matches a button that opens their list in a sheet. `line` writes it out in full.
 */
export function LiveTarget({ live, line = false, className }: { live: LiveState; line?: boolean; className?: string }) {
  const t = useTranslations('phone');
  const [open, setOpen] = useState(false);
  if (!live) return null;
  const to = livePlace(live);
  const body = line ? <LiveLine live={live} /> : <LiveMarks live={live} />;
  const cls = cn('v9p-live', line && 'v9p-live-line', live.kind === 'live' || live.kind === 'lives' ? 'v9p-live-on' : null, className);
  return (
    <>
      {to ? <PlaceLink to={to} className={cls}>{body}</PlaceLink>
        : <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className={cls}>{body}</button>}
      {open && live.kind === 'lives' && (
        <Sheet label={t('live.list')} onClose={() => setOpen(false)}><LiveList matches={live.matches} onPick={() => setOpen(false)} /></Sheet>
      )}
    </>
  );
}

/** The live match's line for a tile: "Na żywo · 1:0", or the next match's day and time. */
export function useLiveWords(live: LiveState): { on: boolean; text: string } | null {
  const season = useSeason();
  const t = useTranslations('phone');
  if (!live) return null;
  if (live.kind === 'live') return { on: true, text: `${t('live.now')} · ${score(live.match)}` };
  if (live.kind === 'lives') return { on: true, text: t('live.many', { n: live.matches.length }) };
  if (live.kind === 'next' && live.match.at !== null) { const w = timeWords(live.match.at, season.zone); return { on: false, text: `${w.weekday} ${w.time}` }; }
  return null;
}

// -- Start, search and the account ---------------------------------------------------------------

/** The organizer's inline logo (or the tournament's name), the link to Start: 44 px tall. */
export function LogoLink({ height = 22, className }: { height?: number; className?: string }) {
  const t = useTranslations('phone');
  const nav = useNav();
  return (
    <PlaceLink to={{ kind: 'start' }} aria-label={t('words.start')} aria-current={nav.place.kind === 'start' ? 'page' : undefined}
      className={cn('v9p-logo', className)}>
      <TournamentLogo height={height} className="max-w-full" />
    </PlaceLink>
  );
}

export function SearchTarget({ model, className, children }: { model: NavigationModel; className?: string; children?: React.ReactNode }) {
  const t = useTranslations('phone');
  return (
    <button type="button" onClick={model.search.open} aria-label={children ? undefined : t('search')} className={cn('v9p-target', className)}>
      <svg aria-hidden viewBox="0 0 24 24" className="w-[21px] h-[21px] shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
      {children}
    </button>
  );
}

/** The person's own things in a sheet: the account's menu, or both ways to sign in for a guest. */
export function AccountContent({ onPick }: { onPick: () => void }) {
  const persona = usePersona();
  const nav = useNav();
  const t = useTranslations('phone');
  if (persona.key !== 'guest') return <AccountMenuItems onPick={onPick} />;
  return (
    <div className="px-4 pt-1 pb-3 grid gap-3">
      <SignInButtons after={nav.place} className="v9-signin-buttons grid gap-2" />
      <PlaceLink to={{ kind: 'privacy' }} onClick={onPick} className="v9p-row !px-0">{t('privacy')}</PlaceLink>
    </div>
  );
}

/** The avatar with its dot (or the sign-in icon for a guest), which opens the account's sheet. */
export function AccountTarget({ className, children }: { className?: string; children?: React.ReactNode }) {
  const persona = usePersona();
  const t = useTranslations('phone');
  const unread = useNotifications().some((n) => n.unread);
  const [open, setOpen] = useState(false);
  const guest = persona.key === 'guest';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label={children ? undefined : guest ? t('signIn') : t('account')} className={cn('v9p-target', className)}>
        {guest ? <LogIn className="w-[21px] h-[21px] shrink-0" aria-hidden /> : (
          <span className="relative shrink-0">
            <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={30} />
            {unread && <Dot className="absolute top-0 right-0" />}
          </span>
        )}
        {children}
      </button>
      {open && <Sheet label={guest ? t('signIn') : t('account')} onClose={() => setOpen(false)}><AccountContent onPick={() => setOpen(false)} /></Sheet>}
    </>
  );
}

// -- The top bar ---------------------------------------------------------------------------------

/**
 * The top bar the versions share: the logo (Start), and as each version wants the live state, search
 * and the account. It writes its height into `--v9-head`.
 */
export function TopBar({ model, live = true, tools = true }: { model: NavigationModel; live?: boolean; tools?: boolean }) {
  const bar = useRef<HTMLDivElement>(null);
  useBarSize(bar, '--v9-head');
  return (
    <div ref={bar} className="v9p-top">
      <LogoLink className="min-w-0" />
      <span className="flex-1" />
      {live && <LiveTarget live={model.live} />}
      {tools && <><SearchTarget model={model} /><AccountTarget /></>}
    </div>
  );
}

// -- Gestures ------------------------------------------------------------------------------------

/** A finger (or the mouse) swiping up from a bar opens what the bar opens; its tap still clicks. */
export function useSwipeUp(onOpen: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const end = () => { start.current = null; };
  return {
    onPointerDown: (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current;
      if (s && s.y - e.clientY > 24 && Math.abs(e.clientX - s.x) < 48) { start.current = null; onOpen(); }
    },
    onPointerUp: end, onPointerCancel: end,
  };
}
