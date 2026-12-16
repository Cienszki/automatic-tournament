'use client';

// The frame's top on a computer: the tournament's mark with its sheet, the five words with their
// underline, the live element, search and the avatar.

import { ChevronDown, Mic, Search, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { SocialLinks, Sponsors, TournamentLogo } from '../../_shared/pieces/links';
import type { Place } from '../../_shared/places';
import type { SeasonMatch } from '../../_shared/season/season';
import { DAY, HOUR, words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { TOURNAMENTS, type TournamentSlug } from '../../_shared/types';
import { WORDS, wordOf, wordPlace } from './model';
import { menuRow, Panel, usePopover } from './Popover';

// -- The five words ------------------------------------------------------------------------------

export function Words({ here, className }: { here: Place; className?: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const current = wordOf(here);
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
  }, [current]);
  return (
    <nav ref={nav} aria-label={t('phone.tabs')} className={cn('relative flex items-stretch h-full', className)}>
      {WORDS.map((w) => (
        <PlaceLink key={w} to={wordPlace(season, w)} aria-current={w === current ? 'page' : undefined} data-word={w}
          className="v9-word relative flex items-center font-logik-extended-bold uppercase tracking-[0.09em] whitespace-nowrap">
          {t(`words.${w}`)}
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

export function LiveElement() {
  const live = useLive();
  const t = useTranslations('v9');
  const pop = usePopover();
  if (!live) return null;
  const to = livePlace(live);
  if (to) return <PlaceLink to={to} className={pill} style={{ border: '1px solid var(--line)' }} title={live.kind === 'live' ? t('live.open') : undefined}><LiveContent live={live} /></PlaceLink>;
  return (
    <div ref={pop.box} className="relative">
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle} className={pill} style={{ border: '1px solid var(--line)' }}><LiveContent live={live} /></button>
      {pop.open && live.kind === 'lives' && <Panel align="right" aria-label={t('live.list')} className="w-[min(420px,calc(100vw-24px))]"><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>}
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

/** A captain's to-dos before the next match: the line-up and the availability. */
export function useTodos(): { roster: boolean; availability: boolean } {
  const season = useSeason();
  const persona = usePersona();
  const next = persona.isCaptain && persona.team && season.drawn ? season.nextOf(persona.team.id) : null;
  const on = next?.status === 'upcoming';
  return { roster: on, availability: on };
}

const Dot = ({ className }: { className?: string }) => <span aria-hidden className={cn('inline-block w-2 h-2 rounded-full', className)} style={{ background: 'var(--accent)', boxShadow: '0 0 0 2px var(--surface)' }} />;

export function AccountMenuItems({ onPick }: { onPick?: () => void }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const nav = useNav();
  const unread = useNotifications().filter((n) => n.unread).length;
  const todos = useTodos();
  const role = persona.isOrganizer ? 'organizer' : persona.isCaster ? 'caster' : persona.isCaptain ? 'captain' : persona.player ? 'player' : 'viewer';
  const sub = 'inline-flex items-center gap-1.5 px-2 py-1.5 text-[13px] rounded-sm transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none';
  const link = (to: Place, label: React.ReactNode, extra?: React.ReactNode) => (
    <PlaceLink to={to} onClick={onPick} className={menuRow}>{label}{extra}</PlaceLink>
  );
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
        {link({ kind: 'account', tab: 'profile' }, t('account.profile'))}
        {persona.team && (
          <div className="pb-1">
            <PlaceLink to={persona.team.place} onClick={onPick} className={menuRow}><span className="flex-1">{t('account.team')}</span><TeamCrest team={persona.team} size={20} /></PlaceLink>
            {season.drawn && (
              <div className="flex flex-wrap gap-x-1 pl-3 pr-4 -mt-1">
                <PlaceLink to={{ kind: 'account', tab: 'matches' }} onClick={onPick} className={sub}>{t('account.matches')}</PlaceLink>
                <PlaceLink to={{ kind: 'account', tab: 'roster' }} onClick={onPick} className={sub}>{t('account.roster')}{todos.roster && <Dot />}</PlaceLink>
                <PlaceLink to={{ kind: 'account', tab: 'availability' }} onClick={onPick} className={sub}>{t('account.availability')}{todos.availability && <Dot />}</PlaceLink>
              </div>
            )}
          </div>
        )}
        {season.registrationOpen && !persona.team && link({ kind: 'account', tab: 'register' }, <span className="flex-1">{t('account.register')}</span>)}
        {link({ kind: 'notifications' }, <span className="flex-1">{t('account.notifications')}</span>, unread > 0 && <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--mark)' }}>{t('account.unread', { n: unread })}</span>)}
        {persona.isOrganizer && link({ kind: 'admin' }, <><Settings2 className="w-4 h-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.admin')}</span></>)}
        {persona.isCaster && link({ kind: 'caster' }, <><Mic className="w-4 h-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.caster')}</span></>)}
      </div>
      <div className="pt-1" style={{ borderTop: '1px solid var(--line)' }}>
        <button type="button" onClick={() => { onPick?.(); nav.choose({ u: 'guest' }); }} className={cn(menuRow, 'opacity-80')}>{t('account.signOut')}</button>
      </div>
    </div>
  );
}

/** "Zaloguj się", or the avatar with its dot and menu. */
export function Account({ className }: { className?: string }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  const pop = usePopover();
  const unread = useNotifications().some((n) => n.unread);
  const todos = useTodos();
  if (persona.key === 'guest') {
    return <PlaceLink to={{ kind: 'signin' }} className={cn('v9-signin inline-flex items-center h-9 px-3.5 text-[13px] font-semibold whitespace-nowrap rounded-full transition-colors hover:bg-[var(--wash)]', className)} style={{ border: '1px solid var(--line-strong)', color: 'var(--ink-heading)' }}>{t('account.signIn')}</PlaceLink>;
  }
  return (
    <div ref={pop.box} className={cn('relative', className)}>
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} aria-label={t('account.menu')} onClick={pop.toggle}
        className="relative w-9 h-9 inline-flex items-center justify-center rounded-full outline-none focus-visible:ring-2 ring-[var(--accent)] transition-[box-shadow]" style={{ boxShadow: pop.open ? '0 0 0 2px var(--accent)' : undefined }}>
        <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={32} />
        {(unread || todos.roster) && <Dot className="absolute top-0 right-0" />}
      </button>
      {pop.open && <Panel align="right" aria-label={t('account.menu')} className="w-[min(300px,calc(100vw-24px))]"><AccountMenuItems onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}

// -- The tournament's mark and its sheet ---------------------------------------------------------

export function TournamentSheet({ onPick }: { onPick?: () => void }) {
  const t = useTranslations('v9');
  const { tournament } = useTournament();
  const season = useSeason();
  const nav = useNav();
  const others = season.world.bundle.editions.filter((e) => e.slug !== season.world.slug);
  const link = 'inline-flex items-center min-h-[36px] text-[14px] font-semibold hover:underline underline-offset-4';
  return (
    <div className="p-5 grid gap-4">
      {tournament?.description && <p className="text-[14px] leading-relaxed line-clamp-4" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
      <div className="flex flex-wrap gap-x-5" style={{ color: 'var(--ink-heading)' }}>
        <PlaceLink to={{ kind: 'rules' }} onClick={onPick} className={link}>{t('sheet.rules')}</PlaceLink>
        {season.has.prizes && <PlaceLink to={{ kind: 'prizes' }} onClick={onPick} className={link}>{t('sheet.prizes')}</PlaceLink>}
        <PlaceLink to={{ kind: 'privacy' }} onClick={onPick} className={link}>{t('sheet.privacy')}</PlaceLink>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
        <SocialLinks size={20} className="-ml-1.5 gap-1" />
        <Sponsors height={30} />
      </div>
      {others.length > 0 && (
        <div className="pt-3" style={{ borderTop: '1px solid var(--line)' }}>
          <p className="text-[11px] uppercase tracking-[0.16em] mb-1" style={{ color: 'var(--ink-muted)' }}>{t('sheet.editions')}</p>
          <ul>
            {others.map((e) => {
              const known = (TOURNAMENTS as readonly string[]).includes(e.slug);
              const body = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.logoUrl ? <img src={e.logoUrl} alt="" className="w-8 h-8 object-contain shrink-0" /> : <span className="w-8 h-8 shrink-0 rounded-full" style={{ background: e.primary }} />}
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{e.name}</span>
                    <span className="block text-[12.5px] truncate" style={{ color: 'var(--ink-muted)' }}>{[t('sheet.teams', { n: e.teams }), e.champion ? t('sheet.champion', { name: e.champion }) : null].filter(Boolean).join(' · ')}</span>
                  </span>
                </>
              );
              return (
                <li key={e.slug}>
                  {known
                    ? <button type="button" className={cn(menuRow, '-mx-4 w-[calc(100%+2rem)]')} onClick={() => { onPick?.(); nav.choose({ t: e.slug as TournamentSlug }, { kind: 'start' }); }}>{body}</button>
                    : <PlaceLink to={{ kind: 'editions' }} onClick={onPick} className={cn(menuRow, '-mx-4 w-[calc(100%+2rem)]')}>{body}</PlaceLink>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Mark({ height = 26, className }: { height?: number; className?: string }) {
  const t = useTranslations('v9');
  const pop = usePopover();
  return (
    <div ref={pop.box} className={cn('relative', className)}>
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} aria-label={t('sheet.open')} onClick={pop.toggle}
        className="v9-mark group flex items-center gap-1.5 h-10 pr-1.5 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm">
        <TournamentLogo height={height} className="max-w-[150px] xl:max-w-[190px]" />
        <ChevronDown className={cn('w-3.5 h-3.5 shrink-0 transition-transform duration-200 opacity-60 group-hover:opacity-100', pop.open && 'rotate-180')} aria-hidden />
      </button>
      {pop.open && <Panel aria-label={t('sheet.open')} className="w-[min(420px,calc(100vw-24px))]"><TournamentSheet onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}

