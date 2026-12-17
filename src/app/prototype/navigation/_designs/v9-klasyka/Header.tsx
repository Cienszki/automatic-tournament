'use client';

// The frame's top on a computer: the tournament's logo (the way to Start), the words with their
// underline, the live element, search and the account. Every part reads the navigation model.

import { ExternalLink, Mic, Search, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import type { Place } from '../../_shared/places';
import { SignInButtons } from '../../_shared/screens/AccountScreens';
import type { SeasonMatch } from '../../_shared/season/season';
import { DAY, HOUR, words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import type { NavigationModel } from './navigation';
import { menuRow, Panel, usePopover, type PanelAlign } from './Popover';
import { useTasks } from './tasks';

// -- The words -----------------------------------------------------------------------------------

export function Words({ model, className }: { model: NavigationModel; className?: string }) {
  const t = useTranslations('v9');
  const current = model.current;
  const nav = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const box = nav.current;
    if (!box) return;
    // As large as the header allows: 14 px, smaller only when a wide heading font would not fit.
    const fit = () => {
      const row = box.parentElement;
      if (!row) return;
      for (const [size, pad] of [[14, 16], [13.5, 13], [13, 10], [12, 8], [11, 6]]) {
        box.style.setProperty('--v9-word', `${size}px`);
        box.style.setProperty('--v9-wpad', `${pad}px`);
        if (row.scrollWidth <= row.clientWidth) break;
      }
    };
    const place = () => {
      fit();
      const el = box.querySelector<HTMLElement>('[aria-current="page"]');
      const u = line.current;
      if (!u) return;
      if (!el) { u.style.opacity = '0'; return; }
      u.style.opacity = '1';
      u.style.transform = `translateX(${el.offsetLeft}px) scaleX(${el.offsetWidth / 100})`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box.parentElement ?? box);
    void document.fonts?.ready.then(place);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [current, model.places.length]);
  return (
    <nav ref={nav} aria-label={t('phone.tabs')} className={cn('relative flex items-stretch h-full', className)}>
      {model.places.map((w) => (
        <PlaceLink key={w.id} to={w.place} aria-current={w.current ? 'page' : undefined} data-word={w.id}
          className="v9-word relative flex items-center gap-1.5 font-logik-extended-bold uppercase tracking-[0.09em] whitespace-nowrap">
          {w.label}
          {w.dot && <Dot className="-mt-2" />}
        </PlaceLink>
      ))}
      <span ref={line} aria-hidden className={cn('v9-underline absolute left-0 bottom-0 h-[3px] w-[100px] origin-left', ready && 'v9-underline-moves')} style={{ background: 'var(--accent)', opacity: 0, boxShadow: '0 0 14px color-mix(in srgb, var(--accent) 70%, transparent)' }} />
    </nav>
  );
}

// -- The live element ----------------------------------------------------------------------------

export type LiveState =
  | { kind: 'registration'; closes: number }
  | { kind: 'next'; match: SeasonMatch; mine: boolean }
  | { kind: 'live'; match: SeasonMatch }
  | { kind: 'lives'; matches: SeasonMatch[] }
  | null;

/** What matters now: registration, the next match, the live one or several; nothing after the final. */
export function useLive(): LiveState {
  const season = useSeason();
  const persona = usePersona();
  if (season.registrationOpen) return { kind: 'registration', closes: season.registration.closes };
  if (season.live.length > 1) return { kind: 'lives', matches: season.live };
  if (season.liveMatch) return { kind: 'live', match: season.liveMatch };
  if (season.champion) return null;
  const mine = persona.team ? season.nextOf(persona.team.id) : null;
  const next = mine?.status === 'upcoming' && mine.at !== null ? mine : season.nextMatch;
  return next && next.at !== null ? { kind: 'next', match: next, mine: next === mine } : null;
}

function left(closes: number, now: number): string {
  const ms = closes - now;
  return ms >= DAY ? shared('common.days', { n: Math.ceil(ms / DAY) }) : shared('common.hours', { n: Math.max(1, Math.ceil(ms / HOUR)) });
}

const score = (m: SeasonMatch) => `${m.scoreA ?? 0}:${m.scoreB ?? 0}`;

/** The live element's words and crests, for the header and the phone's pill. */
export function LiveContent({ live, compact }: { live: Exclude<LiveState, null>; compact?: boolean }) {
  const season = useSeason();
  const now = useNow(30_000);
  const t = useTranslations('v9');
  if (live.kind === 'registration') {
    return <><span className="font-semibold" style={{ color: 'var(--ink-heading)' }}>{t('live.registration')}</span><span aria-hidden style={{ color: 'var(--ink-muted)' }}>·</span><span className="tabular-nums">{left(live.closes, now)}</span></>;
  }
  if (live.kind === 'next') {
    const w = words(live.match.at!, season.zone);
    return (
      <>
        {!compact && <span className="max-xl:hidden" style={{ color: 'var(--ink-muted)' }}>{t(live.mine ? 'live.yours' : 'live.next')}</span>}
        <TeamCrest team={season.team(live.match.a)} size={18} />
        <TeamCrest team={season.team(live.match.b)} size={18} />
        <span className="tabular-nums font-semibold" style={{ color: 'var(--ink-heading)' }}>{w.weekday} {w.time}</span>
      </>
    );
  }
  if (live.kind === 'lives') {
    return <><LiveDot /><span className="font-bold" style={{ color: 'var(--live)' }}>{t('live.many', { n: live.matches.length })}</span><span className="flex -space-x-1">{live.matches.slice(0, 3).map((m) => <TeamCrest key={m.id} team={season.team(m.a)} size={16} />)}</span></>;
  }
  return (
    <>
      <LiveDot />
      <span className="font-bold uppercase tracking-[0.08em] text-[11.5px]" style={{ color: 'var(--live)' }}>{t('live.now')}</span>
      <TeamCrest team={season.team(live.match.a)} size={18} />
      <span className="font-logik-extended-bold tabular-nums text-[13px]" style={{ color: 'var(--ink-heading)' }}>{score(live.match)}</span>
      <TeamCrest team={season.team(live.match.b)} size={18} />
    </>
  );
}

export function livePlace(live: Exclude<LiveState, null>): Place | null {
  if (live.kind === 'registration') return { kind: 'account', tab: 'register' };
  if (live.kind === 'lives') return null;
  return live.match.place;
}

const pill = 'v9-live inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] whitespace-nowrap transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-[var(--accent)]';

/** Several live matches: a small list. */
export function LiveList({ matches, onPick }: { matches: SeasonMatch[]; onPick?: () => void }) {
  const season = useSeason();
  return (
    <ul className="py-1.5">
      {matches.map((m) => (
        <li key={m.id}>
          <PlaceLink to={m.place} onClick={onPick} className={cn(menuRow, 'gap-2.5')}>
            <LiveDot />
            <TeamCrest team={season.team(m.a)} size={20} />
            <span className="flex-1 min-w-0 truncate">{season.team(m.a)?.name}</span>
            <span className="font-logik-extended-bold tabular-nums" style={{ color: 'var(--ink-heading)' }}>{score(m)}</span>
            <span className="flex-1 min-w-0 truncate text-right">{season.team(m.b)?.name}</span>
            <TeamCrest team={season.team(m.b)} size={20} />
          </PlaceLink>
        </li>
      ))}
    </ul>
  );
}

/** The live element of the model (nothing on Start). `align`: where the list of several opens. */
export function LiveElement({ live, align = 'right', className, compact }: { live: LiveState; align?: PanelAlign; className?: string; compact?: boolean }) {
  const t = useTranslations('v9');
  const pop = usePopover();
  if (!live) return null;
  const to = livePlace(live);
  if (to) return <PlaceLink to={to} className={cn(pill, className)} style={{ border: '1px solid var(--line)' }} title={live.kind === 'live' ? t('live.open') : undefined}><LiveContent live={live} compact={compact} /></PlaceLink>;
  return (
    <div ref={pop.box} className="relative">
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle} className={cn(pill, className)} style={{ border: '1px solid var(--line)' }}><LiveContent live={live} compact={compact} /></button>
      {pop.open && live.kind === 'lives' && <Panel align={align} aria-label={t('live.list')} className="w-[min(420px,calc(100vw-24px))]"><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}

// -- Search button -------------------------------------------------------------------------------

export function SearchButton({ onOpen, className }: { onOpen: () => void; className?: string }) {
  const t = useTranslations('v9');
  return (
    <button type="button" onClick={onOpen} aria-label={t('search.open')} title={`${t('search.open')} (/)`}
      className={cn('v9-icon w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-[var(--accent)]', className)}>
      <Search className="w-[18px] h-[18px]" aria-hidden />
    </button>
  );
}

// -- The avatar ----------------------------------------------------------------------------------

/** A captain's open to-dos before the next match: the line-up and the availability. */
export function useTodos(): { roster: boolean; availability: boolean } {
  const { list } = useTasks();
  return { roster: list.some((x) => x.id === 'roster' && !x.done), availability: list.some((x) => x.id === 'availability' && !x.done) };
}

export const Dot = ({ className }: { className?: string }) => <span aria-hidden className={cn('inline-block w-2 h-2 rounded-full', className)} style={{ background: 'var(--accent)', boxShadow: '0 0 0 2px var(--surface)' }} />;

/** The person's own things: profile, Steam, notifications, privacy; the organizer's and the caster's doors; sign out. */
export function AccountMenuItems({ onPick }: { onPick?: () => void }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  const nav = useNav();
  const unread = useNotifications().filter((n) => n.unread).length;
  const role = persona.isOrganizer ? 'organizer' : persona.isCaster ? 'caster' : persona.isCaptain ? 'captain' : persona.player ? 'player' : 'viewer';
  const link = (to: Place, label: React.ReactNode, extra?: React.ReactNode) => (
    <PlaceLink to={to} onClick={onPick} className={menuRow}>{label}{extra}</PlaceLink>
  );
  const steam = persona.player && /^\d{17}$/.test(persona.player.id) ? `https://steamcommunity.com/profiles/${persona.player.id}` : null;
  return (
    <div className="py-1.5">
      <div className="flex items-center gap-3 px-4 pt-2 pb-3" style={{ borderBottom: '1px solid var(--line)' }}>
        <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={40} />
        <div className="min-w-0">
          <p className="font-semibold truncate">{persona.name}</p>
          <p className="text-[12.5px] truncate" style={{ color: 'var(--ink-muted)' }}>{[shared(`account.role.${role}`), persona.team?.name].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div className="py-1">
        {link({ kind: 'account', tab: 'profile' }, <span className="flex-1">{t('account.profile')}</span>)}
        {steam && <a href={steam} target="_blank" rel="noopener noreferrer" onClick={onPick} className={menuRow}><span className="flex-1">{t('account.steam')}</span><ExternalLink className="w-3.5 h-3.5 opacity-60" aria-hidden /></a>}
        {link({ kind: 'notifications' }, <span className="flex-1">{t('account.notifications')}</span>, unread > 0 && <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--mark)' }}>{t('account.unread', { n: unread })}</span>)}
        {persona.isOrganizer && link({ kind: 'admin' }, <><Settings2 className="w-4 h-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.admin')}</span></>)}
        {persona.isCaster && link({ kind: 'caster' }, <><Mic className="w-4 h-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.caster')}</span></>)}
        {link({ kind: 'privacy' }, <span className="flex-1">{t('account.privacy')}</span>)}
      </div>
      <div className="pt-1" style={{ borderTop: '1px solid var(--line)' }}>
        <button type="button" onClick={() => { onPick?.(); nav.choose({ u: 'guest' }); }} className={cn(menuRow, 'opacity-80')}>{t('account.signOut')}</button>
      </div>
    </div>
  );
}

/** A guest's menu: both ways in, and the privacy note. */
function SignInMenu({ onPick }: { onPick?: () => void }) {
  const t = useTranslations('v9');
  const nav = useNav();
  return (
    <div className="p-4 grid gap-3">
      <p className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('account.signInWith')}</p>
      <SignInButtons after={nav.place} className="v9-signin-buttons grid" />
      <PlaceLink to={{ kind: 'privacy' }} onClick={onPick} className="justify-self-start py-1.5 text-[13px] hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('account.privacy')}</PlaceLink>
    </div>
  );
}

/** "Zaloguj się" with its menu, or the avatar with its dot and menu. `align`: where the menu opens. */
export function Account({ className, align = 'right', wide }: { className?: string; align?: PanelAlign; /** The name beside the avatar (a side column). */ wide?: boolean }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  const pop = usePopover();
  const unread = useNotifications().some((n) => n.unread);
  if (persona.key === 'guest') {
    return (
      <div ref={pop.box} className={cn('relative', className)}>
        <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle}
          className={cn('v9-signin inline-flex items-center h-9 px-3.5 text-[13px] font-semibold whitespace-nowrap rounded-full transition-colors hover:bg-[var(--wash)]', wide && 'w-full justify-center')} style={{ border: '1px solid var(--line-strong)', color: 'var(--ink-heading)' }}>
          {t('account.signIn')}
        </button>
        {pop.open && <Panel align={align} aria-label={t('account.signIn')} className="w-[min(300px,calc(100vw-24px))]"><SignInMenu onPick={() => pop.setOpen(false)} /></Panel>}
      </div>
    );
  }
  return (
    <div ref={pop.box} className={cn('relative', className)}>
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} aria-label={t('account.menu')} onClick={pop.toggle}
        className={cn('relative inline-flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 ring-[var(--accent)] transition-[box-shadow,background-color]', wide ? 'w-full h-11 px-1.5 hover:bg-[var(--wash)]' : 'w-9 h-9 justify-center')} style={{ boxShadow: pop.open ? '0 0 0 2px var(--accent)' : undefined }}>
        <span className="relative shrink-0">
          <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={32} />
          {unread && <Dot className="absolute top-0 right-0" />}
        </span>
        {wide && <span className="v9-side-label min-w-0 flex-1 text-left text-[13.5px] font-semibold truncate">{persona.name}</span>}
      </button>
      {pop.open && <Panel align={align} aria-label={t('account.menu')} className="w-[min(300px,calc(100vw-24px))]"><AccountMenuItems onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}

// -- The way to Start ------------------------------------------------------------------------------

/** The organizer's inline logo, the link to Start; without one, nothing (Start is a word then). */
export function HomeLogo({ height = 26, className }: { height?: number; className?: string }) {
  const t = useTranslations('v9');
  const nav = useNav();
  return (
    <PlaceLink to={{ kind: 'start' }} aria-label={t('words.start')} aria-current={nav.place.kind === 'start' ? 'page' : undefined}
      className={cn('v9-mark flex items-center h-10 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm', className)}>
      <TournamentLogo height={height} className="max-w-[170px] xl:max-w-[210px]" />
    </PlaceLink>
  );
}
