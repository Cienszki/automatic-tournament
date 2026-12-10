'use client';

// The broadcast's graphics: the bug with the on-air light, the lower third, the ticker with the
// studio strap, the running order and the wipe between scenes.

import { Bell, ChevronLeft, ChevronRight, ListVideo, Pause, Play, Search, UserRound, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useHeadlines, useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import { samePlace, type Place } from '../../_shared/places';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import { Countdown, useLiveGame, clockText } from '../../_shared/pieces/matches';
import { fold } from '../../_shared/season/slugs';
import type { Team } from '../../_shared/season/world';
import { ResizedImage } from '@/ui/resized-image';
import { teamLogoSource } from '@/ui/image-copies';
import { t as shared } from '../../_shared/text';
import { whenText, type Block } from './order';

/** Top corner: the tournament's mark and what is on air now, as a link. */
export function Bug({ compact }: { compact?: boolean }) {
  const t = useTranslations('v6');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const live = season.liveMatch;
  const game = useLiveGame(live);
  const next = persona.team ? season.nextOf(persona.team.id) ?? season.nextMatch : season.nextMatch;
  let now_: React.ReactNode = null;
  if (live) {
    now_ = (
      <PlaceLink to={live.place} className="tm-bug-now tm-onair flex items-center gap-2.5 pl-3 pr-3.5 h-full">
        <LiveDot className="!bg-white" /><span className="font-bold uppercase tracking-[.14em] text-[12px] whitespace-nowrap">{t('onAir')}</span>
        <TeamCrest team={season.team(live.a)} size={22} /><span className="font-logik-extended-bold tabular-nums text-[15px]">{live.scoreA}:{live.scoreB}</span><TeamCrest team={season.team(live.b)} size={22} />
        {game && !compact && <span className="tabular-nums text-[12px] opacity-80">{clockText(game.clock)}</span>}
      </PlaceLink>
    );
  } else if (season.registrationOpen) {
    now_ = <PlaceLink to={persona.team ? { kind: 'teams' } : { kind: 'account', tab: 'register' }} className="tm-bug-now flex items-center gap-2.5 px-3.5 h-full"><span className="text-[12px] font-bold uppercase tracking-[.14em]">{t('scenes.countdown')}</span><span className="font-logik-extended-bold tabular-nums text-[15px]"><Countdown to={season.registration.closes} /></span></PlaceLink>;
  } else if (next?.at && !season.champion) {
    now_ = <PlaceLink to={next.place} className="tm-bug-now flex items-center gap-2 px-3.5 h-full"><TeamCrest team={season.team(next.a)} size={20} /><span className="font-logik-extended-bold tabular-nums text-[14px] whitespace-nowrap">{whenText(t, season, next.at, now)}</span><TeamCrest team={season.team(next.b)} size={20} /></PlaceLink>;
  }
  return (
    <div className="tm-bug flex items-stretch h-11">
      <PlaceLink to={{ kind: 'start' }} aria-label={t('programme')} className="tm-bug-mark flex items-center px-3.5">{compact ? <TournamentLogo kind="organizer" height={26} className="rounded-full" /> : <TournamentLogo kind="inline" height={26} className="max-w-[220px]" />}</PlaceLink>
      {now_}
    </div>
  );
}

export interface LowerThirdProps {
  name: string;
  line: string | null;
  /** A crest (team close-up) or face (player). */
  badge?: React.ReactNode;
  /** Where the name leads (a programme scene's place). */
  to?: Place | null;
  /** Seconds of the scene while the director plays; null when not playing. */
  seconds: number | null;
  /** Shown on Start when the visitor took control. */
  paused: boolean;
  onResume?: () => void;
  onPause?: () => void;
  /** Close-up order: items under the name. */
  order?: { key: string; label: React.ReactNode; to?: Place; run?: () => void; on?: boolean }[];
  prev?: { label: string; run: () => void } | null;
  next?: { label: string; run: () => void } | null;
  onOrder: () => void;
  /** A sideways swipe on the strap (phone): the neighbouring scene. */
  onSwipe?: (dir: 1 | -1) => void;
  sceneKey: string;
  compact?: boolean;
}

export function LowerThird({ name, line, badge, to, seconds, paused, onResume, onPause, order, prev, next, onOrder, onSwipe, sceneKey, compact }: LowerThirdProps) {
  const swipe = useRef<number | null>(null);
  const t = useTranslations('v6');
  const title = (
    <span className="tm-lt-name flex items-center gap-3 min-w-0">
      {badge}
      <span data-screen-title tabIndex={-1} className="min-w-0 truncate font-logik-extended-bold uppercase">{name}</span>
    </span>
  );
  return (
    <div className={cn('tm-lt flex items-end gap-3', compact && 'tm-lt-compact')}>
      <div key={sceneKey} className="tm-lt-strap min-w-0 flex flex-col"
        onTouchStart={(e) => { swipe.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const x = swipe.current; swipe.current = null; if (x === null || !onSwipe) return; const dx = e.changedTouches[0].clientX - x; if (Math.abs(dx) > 50) onSwipe(dx < 0 ? 1 : -1); }}>
        <div className="flex items-stretch min-w-0">
          <span className="tm-lt-bar shrink-0" aria-hidden />
          {to ? <PlaceLink to={to} className="tm-lt-main tm-lt-in min-w-0 flex items-center">{title}</PlaceLink> : <h2 className="tm-lt-main tm-lt-in min-w-0 flex items-center">{title}</h2>}
        </div>
        {(line || order?.length) && (
          <div className="tm-lt-sub tm-lt-in2 flex items-center gap-4 min-w-0">
            {line && <span className="truncate">{line}</span>}
            {order?.map((o) => o.to
              ? <PlaceLink key={o.key} to={o.to} className={cn('tm-lt-chip shrink-0', o.on && 'tm-lt-chip-on')}>{o.label}</PlaceLink>
              : <button key={o.key} type="button" onClick={o.run} className={cn('tm-lt-chip shrink-0', o.on && 'tm-lt-chip-on')}>{o.label}</button>)}
          </div>
        )}
        {seconds !== null && <span className="tm-lt-progress" style={{ animationDuration: `${seconds}s` }} aria-hidden />}
      </div>
      <div className="tm-lt-tools ml-auto flex items-center gap-1 shrink-0">
        {paused && onResume && <button type="button" onClick={onResume} className="tm-tool tm-resume flex items-center gap-2 px-3.5"><Play className="w-4 h-4" aria-hidden /><span className={cn(compact && 'sr-only')}>{t('back')}</span></button>}
        {!paused && onPause && <button type="button" onClick={onPause} aria-label={t('pause')} title={t('pause')} className="tm-tool w-11"><Pause className="w-4 h-4 mx-auto" aria-hidden /></button>}
        {prev && <button type="button" onClick={prev.run} aria-label={prev.label} title={prev.label} className="tm-tool w-11"><ChevronLeft className="w-5 h-5 mx-auto" aria-hidden /></button>}
        {next && <button type="button" onClick={next.run} aria-label={next.label} title={next.label} className="tm-tool w-11"><ChevronRight className="w-5 h-5 mx-auto" aria-hidden /></button>}
        {compact && <StudioButton />}
        <button type="button" onClick={onOrder} className="tm-tool flex items-center gap-2 px-3.5" aria-keyshortcuts="o"><ListVideo className="w-[18px] h-[18px]" aria-hidden /><span className={cn(compact && 'sr-only')}>{t('order')}</span></button>
      </div>
    </div>
  );
}

/** On a phone, the visitor in one button beside the running order: my team, else the account. */
function StudioButton() {
  const t = useTranslations('v6');
  const persona = usePersona();
  const season = useSeason();
  const unread = useNotifications().filter((n) => n.unread).length;
  const to: Place = persona.key === 'guest' ? { kind: 'signin' } : persona.team ? { kind: 'account', tab: season.drawn ? 'matches' : 'roster' } : { kind: 'account', tab: 'profile' };
  return (
    <PlaceLink to={to} aria-label={persona.team ? t('myTeam') : persona.name ?? t('signIn')} className="tm-tool relative w-12 grid place-items-center">
      {persona.team ? <TeamCrest team={persona.team} size={26} /> : persona.key === 'guest' ? <UserRound className="w-5 h-5" aria-hidden /> : <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={26} />}
      {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full grid place-items-center text-[10px] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>{unread}</span>}
    </PlaceLink>
  );
}

/** The visitor's strap at the end of the ticker. */
export function Studio({ compact }: { compact?: boolean }) {
  const t = useTranslations('v6');
  const persona = usePersona();
  const season = useSeason();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') return <PlaceLink to={{ kind: 'signin' }} className="tm-studio flex items-center px-4 text-[13px] font-bold whitespace-nowrap">{t('signIn')}</PlaceLink>;
  return (
    <div className="tm-studio flex items-stretch">
      {persona.team && <PlaceLink to={{ kind: 'account', tab: season.drawn ? 'matches' : 'roster' }} aria-label={t('myTeam')} title={t('myTeam')} className="flex items-center gap-2 px-3"><TeamCrest team={persona.team} size={22} />{!compact && <span className="text-[13px] font-semibold max-w-[140px] truncate">{persona.team.name}</span>}</PlaceLink>}
      <PlaceLink to={{ kind: 'account', tab: 'profile' }} className="flex items-center gap-2 px-3" aria-label={persona.name ?? ''}><PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={22} />{!compact && <span className="text-[13px] font-semibold max-w-[110px] truncate">{persona.name}</span>}</PlaceLink>
      <PlaceLink to={{ kind: 'notifications' }} aria-label={t('bell', { n: unread })} title={t('bell', { n: unread })} className="relative grid place-items-center w-10"><Bell className="w-4 h-4" aria-hidden />{unread > 0 && <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full grid place-items-center text-[10px] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>{unread}</span>}</PlaceLink>
      {(persona.isCaster || persona.isOrganizer) && <PlaceLink to={{ kind: persona.isCaster ? 'caster' : 'admin' }} className="flex items-center px-3 text-[12px] font-bold uppercase tracking-wider whitespace-nowrap">{t('control')}</PlaceLink>}
    </div>
  );
}

/** The headlines, moving slowly; each is a link; the pointer or the focus stops them. */
export function Ticker({ compact }: { compact?: boolean }) {
  const t = useTranslations('v6');
  const stories = useHeadlines();
  const reduced = useReducedMotion();
  const items = stories.map((s) => (
    <PlaceLink key={s.id} to={s.place} className="tm-tick-item inline-flex items-center gap-3 px-5 whitespace-nowrap">
      <span className="tm-tick-dot" aria-hidden />{s.kind === 'live' && <LiveDot className="w-1.5 h-1.5" />}{s.text}
    </PlaceLink>
  ));
  const seconds = Math.max(30, stories.reduce((n, s) => n + s.text.length, 0) * 0.28);
  return (
    <div className="tm-ticker flex items-stretch">
      <span className="tm-tick-label shrink-0 w-2" aria-hidden />
      <div className={cn('tm-tick-track relative flex-1 min-w-0 overflow-hidden', reduced && 'overflow-x-auto nav-noscroll')} aria-label={t('ticker')}>
        <div className={cn('tm-tick-run flex w-max items-stretch h-full', !reduced && 'tm-tick-moving')} style={{ animationDuration: `${seconds}s` }}>
          <div className="flex items-stretch">{items}</div>
          {!reduced && <div className="flex items-stretch" aria-hidden inert>{items}</div>}
        </div>
      </div>
      {!compact && <Studio />}
    </div>
  );
}

/** A crest in the running order: the site's small copy, loaded at once (the list opens all of them together). */
function OrderCrest({ team }: { team: Team }) {
  const [failed, setFailed] = useState(false);
  if (!team.logoUrl || failed) return <TeamCrest team={team} size={22} />;
  return <ResizedImage source={teamLogoSource(team.logoUrl)} sizes="22px" alt="" loading="eager" decoding="async" onError={() => setFailed(true)} className="w-[22px] h-[22px] object-contain shrink-0" />;
}

export interface OrderHandle { focusFilter: () => void }

/** The running order: every scene of the site, in blocks; the current one is on air. */
export const RunningOrder = forwardRef<OrderHandle, { blocks: Block[]; here: Place; onClose: () => void; onPick: (p: Place) => void; phone?: boolean }>(function RunningOrder({ blocks, here, onClose, onPick, phone }, ref) {
  const t = useTranslations('v6');
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({ focusFilter: () => input.current?.focus() }), []);
  useEffect(() => { const el = list.current?.querySelector<HTMLElement>('[data-onair]'); el?.scrollIntoView({ block: 'center' }); if (!phone) input.current?.focus(); }, [phone]);
  const shown = useMemo(() => {
    const f = fold(q);
    return blocks.map((b) => ({ ...b, items: f ? b.items.filter((x) => fold(`${x.title} ${b.title}`).includes(f)) : b.items })).filter((b) => b.items.length);
  }, [blocks, q]);
  const move = (dir: 1 | -1) => {
    const all = Array.from(list.current?.querySelectorAll<HTMLElement>('a[href]') ?? []);
    const i = all.indexOf(document.activeElement as HTMLElement);
    const next = all[i < 0 ? (dir > 0 ? 0 : all.length - 1) : Math.max(0, Math.min(all.length - 1, i + dir))];
    next?.focus();
  };
  return (
    <div className={cn('tm-order fixed z-[40] flex flex-col', phone ? 'inset-0' : 'top-0 right-0 bottom-0 w-[400px]')} role="dialog" aria-modal="true" aria-label={t('order')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (q) setQ(''); else onClose(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); move(1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); move(-1); }
        if (e.key === 'Enter' && e.target === input.current) { e.preventDefault(); list.current?.querySelector<HTMLAnchorElement>('a[href]')?.click(); }
      }}>
      <div className="shrink-0 flex items-center gap-2 h-14 pl-4 pr-2 tm-order-head">
        <Search className="w-4 h-4 shrink-0 opacity-60" aria-hidden />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('filter')} placeholder={t('order')} className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:opacity-60" />
        <button type="button" onClick={onClose} aria-label={shared('common.close')} className="tm-tool w-11 h-11 grid place-items-center"><X className="w-5 h-5" aria-hidden /></button>
      </div>
      <div ref={list} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll pb-6">
        {shown.map((b) => (
          <section key={b.id} className="pt-4">
            <h3 className="tm-order-block px-4 pb-1.5">{b.title}</h3>
            <ul>
              {b.items.map((x) => {
                const on = samePlace(x.place, here);
                return (
                  <li key={`${b.id}:${x.title}:${x.place.kind}`}>
                    <PlaceLink to={x.place} data-onair={on || undefined} onClick={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); onPick(x.place); } }}
                      className={cn('tm-order-item flex items-center gap-3 px-4', phone ? 'min-h-[52px]' : 'min-h-[40px]')}>
                      {x.team ? <OrderCrest team={x.team} /> : <span className="w-[22px] shrink-0" aria-hidden />}
                      <span className="flex-1 min-w-0 truncate">{x.title}</span>
                      {x.live && <LiveDot className="w-1.5 h-1.5" />}
                      {on && <span className="tm-onair-tag shrink-0">{t('here')}</span>}
                    </PlaceLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!shown.length && <p className="px-4 py-8 opacity-70">{t('nothing')}</p>}
      </div>
    </div>
  );
});

/** The cut: bars in the tournament's colours sweep the frame while the new scene is already under them. */
export function Wipe({ cue }: { cue: string }) {
  const reduced = useReducedMotion();
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced) return;
    bars.current.forEach((el, i) => {
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ transform: 'translateX(-130%) skewX(-14deg)', opacity: 1 }, { transform: 'translateX(130vw) skewX(-14deg)', opacity: 1 }], { duration: 380, delay: i * 40, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'backwards' });
    });
  }, [cue, reduced]);
  return (
    <div className="tm-wipe fixed inset-0 z-[30] pointer-events-none overflow-hidden" aria-hidden>
      {[0, 1, 2].map((i) => <span key={i} ref={(el) => { bars.current[i] = el; }} className={`tm-wipe-bar tm-wipe-${i}`} />)}
    </div>
  );
}
