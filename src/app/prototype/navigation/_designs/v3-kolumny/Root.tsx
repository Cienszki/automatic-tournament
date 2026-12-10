'use client';

// The first column: the tournament's mark, what is on now, the sections with a living line each, a
// search, and at its foot the visitor and the tournament's small words. Folds to a rail of icons
// that opens over the columns on hover.

import { Bell, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { forwardRef, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { NavScope, useNav, type Nav } from '../../_shared/nav';
import { samePlace, type Place } from '../../_shared/places';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { Countdown, useLiveGame, clockText } from '../../_shared/pieces/matches';
import { TournamentLogo } from '../../_shared/pieces/links';
import { search } from '../../_shared/season/search';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { PlaceLink } from '../../_shared/nav';
import { useColumns } from './state';
import { familyOf } from './trail';
import { useSections, whenText } from './sections';

/** The root's links open a fresh row of columns. */
export function RootScope({ children }: { children: React.ReactNode }) {
  const c = useColumns();
  const first = c.trail.places[0];
  const over = useMemo<Partial<Nav>>(() => ({
    go: (to, options) => c.openFrom(-1, to, false, options?.replace),
    href: (to) => c.hrefFrom(-1, to),
    isCurrent: (to) => (familyOf(to) === familyOf(first) && (familyOf(to) !== 'tables' || to.kind === first.kind)) || (to.kind === 'teams' && (first.kind === 'team' || first.kind === 'player')) || (to.kind === 'tables' && first.kind === 'group') || (to.kind === 'stats' && first.kind === 'stats-page'),
  }), [c, first]);
  return <NavScope over={over}>{children}</NavScope>;
}

/** What is on now: the live match, registration, the next match or the champion. */
export function NowBlock({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const live = season.liveMatch;
  const game = useLiveGame(live);
  if (live) {
    const a = season.team(live.a);
    const b = season.team(live.b);
    return (
      <PlaceLink to={live.place} className={cn('kol-now group block', className)} data-live>
        <span className="flex items-center gap-2 text-[11.5px] font-bold" style={{ color: 'var(--live)' }}><LiveDot />{shared('common.live')}{game && <span className="ml-auto tabular-nums font-normal" style={{ color: 'var(--ink-muted)' }}>{shared('match.game', { n: game.number })} · {clockText(game.clock)}</span>}</span>
        <span className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <span className="flex flex-col items-center gap-1 min-w-0"><TeamCrest team={a} size={compact ? 30 : 40} /><span className="w-full text-center text-[11.5px] font-semibold leading-tight line-clamp-2 [overflow-wrap:anywhere]">{a?.name}</span></span>
          <span className="font-logik-extended-bold tabular-nums text-[26px] leading-none" style={{ color: 'var(--ink-title)' }}>{live.scoreA}:{live.scoreB}</span>
          <span className="flex flex-col items-center gap-1 min-w-0"><TeamCrest team={b} size={compact ? 30 : 40} /><span className="w-full text-center text-[11.5px] font-semibold leading-tight line-clamp-2 [overflow-wrap:anywhere]">{b?.name}</span></span>
        </span>
      </PlaceLink>
    );
  }
  if (season.registrationOpen) {
    const w = words(season.registration.closes, season.zone);
    const to: Place = persona.team ? { kind: 'teams' } : { kind: 'account', tab: 'register' };
    return (
      <PlaceLink to={to} className={cn('kol-now group block', className)}>
        <span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{t('closes', { date: w.dateLong, time: w.time })}</span>
        <span className="block font-logik-extended-bold text-[22px] leading-tight mt-1" style={{ color: 'var(--ink-title)' }}><Countdown to={season.registration.closes} /></span>
        <span className="kol-cta mt-2 flex items-center justify-between text-[13px] font-bold">{persona.team ? t('signedUp', { n: season.teams.length }) : shared('start.register')}<span aria-hidden>→</span></span>
      </PlaceLink>
    );
  }
  if (season.champion) {
    return (
      <PlaceLink to={season.champion.place} className={cn('kol-now group flex items-center gap-3', className)}>
        <TeamCrest team={season.champion} size={44} />
        <span className="min-w-0"><span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{t('champion')}</span><span className="block font-logik-extended-bold text-[15px] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{season.champion.name}</span></span>
      </PlaceLink>
    );
  }
  const mine = persona.team ? season.nextOf(persona.team.id) : null;
  const next = mine ?? season.nextMatch;
  if (!next) return null;
  const a = season.team(next.a);
  const b = season.team(next.b);
  return (
    <PlaceLink to={next.place} className={cn('kol-now group block', className)}>
      <span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{shared(mine ? 'schedule.mine' : 'schedule.next')}</span>
      <span className="mt-2 flex items-center gap-2"><TeamCrest team={a} size={26} /><span className="flex-1 min-w-0 truncate text-[13px] font-semibold">{a?.name ?? shared('common.tbd')}</span></span>
      <span className="mt-1 flex items-center gap-2"><TeamCrest team={b} size={26} /><span className="flex-1 min-w-0 truncate text-[13px] font-semibold">{b?.name ?? shared('common.tbd')}</span></span>
      {next.at !== null && <span className="mt-2 block font-logik-extended-bold tabular-nums text-[15px]" style={{ color: 'var(--ink-heading)' }}>{whenText(t, season, next.at, now)}</span>}
    </PlaceLink>
  );
}

function SearchResults({ query, onPick }: { query: string; onPick: () => void }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const results = useMemo(() => search(season, query, 4), [season, query]);
  if (!results.length) return <p className="px-4 py-6 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('nothing')}</p>;
  return (
    <div className="pb-4">
      {results.map((g) => (
        <section key={g.group} className="mt-3">
          <h3 className="px-4 pb-1 text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{g.label}</h3>
          <ul>
            {g.items.map((x) => (
              <li key={x.id}>
                <PlaceLink to={x.place} onClick={onPick} className="kol-row flex items-center gap-2.5 px-4 py-1.5 min-h-[40px]">
                  {x.image !== undefined && <TeamCrest team={{ name: x.title, logoUrl: x.image ?? null, tag: null }} size={22} />}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{x.title}</span>{x.sub && <span className="block truncate text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{x.sub}</span>}</span>
                </PlaceLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function You() {
  const t = useTranslations('v3');
  const persona = usePersona();
  const season = useSeason();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') {
    return <PlaceLink to={{ kind: 'signin' }} className="kol-row flex items-center gap-3 px-4 min-h-[48px] text-[14px] font-semibold">{t('signIn')}</PlaceLink>;
  }
  const doors: Place[] = [...(persona.isCaster ? [{ kind: 'caster' } as Place] : []), ...(persona.isOrganizer ? [{ kind: 'admin' } as Place] : [])];
  return (
    <div>
      {persona.team && (
        <PlaceLink to={{ kind: 'account', tab: season.drawn ? 'matches' : 'roster' }} className="kol-row flex items-center gap-3 px-4 min-h-[48px]">
          <TeamCrest team={persona.team} size={28} />
          <span className="min-w-0 flex-1"><span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{t('myTeam')}</span><span className="block truncate text-[13.5px] font-semibold">{persona.team.name}</span></span>
        </PlaceLink>
      )}
      <div className="flex items-stretch">
        <PlaceLink to={{ kind: 'account', tab: 'profile' }} className="kol-row flex-1 min-w-0 flex items-center gap-3 px-4 min-h-[48px]">
          <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={28} />
          <span className="min-w-0 truncate text-[13.5px] font-semibold">{persona.name}</span>
        </PlaceLink>
        <PlaceLink to={{ kind: 'notifications' }} aria-label={t('bell', { n: unread })} title={t('bell', { n: unread })} className="kol-row relative w-12 grid place-items-center">
          <Bell className="w-[18px] h-[18px]" aria-hidden />
          {unread > 0 && <span className="absolute top-2.5 right-2 min-w-4 h-4 px-1 rounded-full grid place-items-center text-[10px] font-bold text-white" style={{ background: 'var(--accent)' }}>{unread}</span>}
        </PlaceLink>
      </div>
      {doors.map((d) => <PlaceLink key={d.kind} to={d} className="kol-row flex items-center px-4 min-h-[40px] text-[13px] font-semibold">{shared(`places.${d.kind}`)}</PlaceLink>)}
    </div>
  );
}

function SmallWords() {
  const season = useSeason();
  const list: Place[] = [{ kind: 'rules' }, ...(season.has.prizes ? [{ kind: 'prizes' } as Place] : []), { kind: 'privacy' }, ...(season.has.otherEditions ? [{ kind: 'editions' } as Place] : [])];
  return (
    <nav className="px-4 pt-2 pb-3 flex flex-wrap gap-x-3.5 gap-y-0.5">
      {list.map((p) => <PlaceLink key={p.kind} to={p} className="kol-word py-1 text-[12.5px]">{shared(`places.${p.kind}`)}</PlaceLink>)}
    </nav>
  );
}

export const Root = forwardRef<HTMLInputElement, { className?: string }>(function Root({ className }, searchRef) {
  const t = useTranslations('v3');
  const sections = useSections();
  const [query, setQuery] = useState('');
  return (
    <RootScope>
      <nav aria-label={t('sections')} className={cn('kol-root h-full flex flex-col', className)}>
        <PlaceLink to={{ kind: 'start' }} className="shrink-0 flex items-center px-4 h-[64px]" aria-label={t('today')}>
          <TournamentLogo kind="inline" height={30} className="max-w-[200px]" />
        </PlaceLink>
        <div className="shrink-0 px-3 pb-2">
          <label className="kol-search flex items-center gap-2 px-2.5 h-9">
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('search')} placeholder={t('search')}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setQuery(''); (e.target as HTMLInputElement).blur(); }
                if (e.key === 'Enter') { const a = (e.currentTarget.closest('nav')?.querySelector('[data-results] a') as HTMLAnchorElement | null); a?.click(); }
              }}
              className="flex-1 min-w-0 bg-transparent outline-none text-[13.5px] placeholder:text-[color:var(--ink-muted)]" style={{ color: 'var(--ink)' }} />
            {query && <button type="button" aria-label={shared('common.close')} onClick={() => setQuery('')}><X className="w-4 h-4" aria-hidden /></button>}
          </label>
        </div>
        <div className="kol-list flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll">
          {query.trim() ? <div data-results><SearchResults query={query} onPick={() => setQuery('')} /></div> : (
            <>
              <NowBlock className="mx-3 mb-2" />
              <ul>
                {sections.map((s) => (
                  <li key={s.place.kind}>
                    <PlaceLink to={s.place} className="kol-row kol-section flex items-start gap-3 px-4 py-2">
                      <s.Icon className="kol-ico w-[17px] h-[17px] mt-[3px] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-semibold leading-snug">{s.title}</span>
                        {s.line && <span className="kol-line flex items-center gap-1.5 text-[12px] leading-snug" style={{ color: s.live ? 'var(--ink)' : 'var(--ink-muted)' }}>{s.live && <LiveDot className="w-1.5 h-1.5" />}<span className="truncate">{s.line}</span></span>}
                      </span>
                    </PlaceLink>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="shrink-0 kol-foot">
          <You />
          <SmallWords />
        </div>
      </nav>
    </RootScope>
  );
});

/** The folded first column: the mark, what is live, and the sections as icons. */
export function Rail() {
  const t = useTranslations('v3');
  const season = useSeason();
  const sections = useSections();
  const persona = usePersona();
  const nav = useNav();
  const live = season.liveMatch;
  return (
    <RootScope>
      <nav aria-label={t('sections')} className="kol-rail h-full flex flex-col items-stretch">
        <PlaceLink to={{ kind: 'start' }} aria-label={t('today')} className="h-[64px] grid place-items-center"><TournamentLogo kind="organizer" height={30} className="rounded-full" /></PlaceLink>
        {live && <PlaceLink to={live.place} title={shared('common.live')} className="kol-row relative grid place-items-center h-[52px]"><span className="flex -space-x-1.5"><TeamCrest team={season.team(live.a)} size={22} /><TeamCrest team={season.team(live.b)} size={22} /></span><LiveDot className="absolute top-2 right-2.5 w-1.5 h-1.5" /></PlaceLink>}
        <ul className="flex-1 min-h-0 overflow-y-auto nav-noscroll">
          {sections.map((s) => (
            <li key={s.place.kind}><PlaceLink to={s.place} title={s.title} aria-label={s.title} className="kol-row kol-section relative grid place-items-center h-[46px]"><s.Icon className="kol-ico w-[19px] h-[19px]" />{s.live && <LiveDot className="absolute top-2 right-3 w-1.5 h-1.5" />}</PlaceLink></li>
          ))}
        </ul>
        <PlaceLink to={persona.key === 'guest' ? { kind: 'signin' } : { kind: 'account', tab: 'profile' }} aria-label={persona.name ?? t('signIn')} className="kol-row grid place-items-center h-[56px]" aria-current={samePlace(nav.place, { kind: 'account', tab: 'profile' }) ? 'page' : undefined}>
          <PlayerAvatar player={{ name: persona.name ?? '?', avatar: persona.avatar }} size={28} />
        </PlaceLink>
      </nav>
    </RootScope>
  );
}

