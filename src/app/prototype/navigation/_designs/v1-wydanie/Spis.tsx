'use client';

// "Spis": the paper's index, lying under everything. It comes up from below over the page you are
// on: every section with one line of today, every team, all 23 stats pages, you. Typing filters it.

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useAccountTabs } from '../../_shared/screens/AccountScreens';
import { useNotifications, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { samePlace, type Place } from '../../_shared/places';
import { HeroIcon, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { statsPages } from '../../_shared/season/resolve';
import { search, sections } from '../../_shared/season/search';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { useSpis } from './you';

function useLines(): Map<string, string> {
  const season = useSeason();
  const t = useTranslations('v1');
  return useMemo(() => {
    const out = new Map<string, string>();
    const m = season.liveMatch ?? season.nextMatch;
    if (m?.a && m.b) {
      const w = words(m.at ?? m.start, season.zone);
      out.set('schedule', m.status === 'live' ? t('lines.live', { a: season.team(m.a)?.name ?? '', b: season.team(m.b)?.name ?? '' }) : t('lines.next', { day: w.weekday, time: w.time }));
    }
    if (season.leader) out.set('tables', t('lines.leader', { team: season.leader.team.name }));
    out.set('teams', t('lines.teams', { n: season.teams.length }));
    if (season.champion) out.set('bracket', t('lines.champion', { team: season.champion.name }));
    return out;
  }, [season, t]);
}

function Item({ to, children, line, className }: { to: Place; children: React.ReactNode; line?: string; className?: string }) {
  const { place } = useNav();
  const here = samePlace(place, to);
  return (
    <li className={className}>
      <PlaceLink to={to} className="group v1-focus flex items-baseline gap-3 py-1.5 min-w-0" style={{ color: here ? 'var(--mark)' : 'var(--ink)' }}>
        <span className="min-w-0 font-semibold text-[15px] group-hover:underline underline-offset-4">{children}</span>
        {line && <span className="min-w-0 truncate text-[13px]" style={{ color: 'var(--ink-muted)' }}>{line}</span>}
      </PlaceLink>
    </li>
  );
}

function Column({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0', className)}>
      <h2 className="font-logik-extended-bold text-[17px] pb-1.5 mb-1" style={{ color: 'var(--ink-title)', borderBottom: '2px solid var(--ink-title)' }}>{title}</h2>
      {children}
    </section>
  );
}

function Index() {
  const t = useTranslations('v1');
  const season = useSeason();
  const persona = usePersona();
  const tabs = useAccountTabs();
  const lines = useLines();
  const unread = useNotifications().filter((n) => n.unread).length;
  const plays = sections(season).filter((s) => ['swiss', 'tables', 'lan', 'bracket', 'schedule', 'teams'].includes(s.place.kind));
  const house = sections(season).filter((s) => ['start', 'cards', 'pickem', 'fantasy', 'rules', 'prizes', 'privacy', 'editions'].includes(s.place.kind));
  const pages = statsPages(season);
  const groups = ['main', 'play', 'players', 'teams', 'heroes', 'records'];
  return (
    <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
      <div className="grid gap-8 content-start">
        <Column title={t('index.sections')}>
          <ul>{plays.map((s) => <Item key={s.place.kind} to={s.place} line={lines.get(s.place.kind)}>{s.title}</Item>)}</ul>
          {season.tables.length > 1 && <ul className="mt-1 flex flex-wrap gap-x-4">{season.tables.map((x) => <Item key={x.group.id} to={x.group.place}>{x.group.name}</Item>)}</ul>}
        </Column>
        <Column title={t('index.house')}>
          <ul>{house.map((s) => <Item key={s.place.kind} to={s.place}>{s.title}</Item>)}</ul>
        </Column>
      </div>
      <Column title={t('index.teams')}>
        <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-x-4">
          {season.teams.map((x) => (
            <li key={x.id} className="min-w-0">
              <PlaceLink to={x.place} className="group v1-focus flex items-center gap-2 py-1 min-w-0">
                <TeamCrest team={x} size={22} /><span className="min-w-0 truncate text-[14px] group-hover:underline underline-offset-4">{x.name}</span>
              </PlaceLink>
            </li>
          ))}
        </ul>
      </Column>
      <Column title={t('index.stats')}>
        {groups.map((g) => {
          const list = pages.filter((p) => p.group === g);
          return (
            <div key={g} className="mb-2">
              <p className="pt-1 text-[12px]" style={{ color: 'var(--ink-muted)' }}>{t(`groups.${g}`)}</p>
              <ul className="flex flex-wrap gap-x-4">{list.map((p) => <Item key={p.id} to={p.place}>{p.title}</Item>)}</ul>
            </div>
          );
        })}
        <ul className="flex flex-wrap gap-x-4 pt-1" style={{ borderTop: '1px solid var(--line)' }}>
          <Item to={{ kind: 'stats' }}>{shared('places.stats')}</Item>
          <Item to={{ kind: 'stats-advanced' }}>{shared('places.statsAdvanced')}</Item>
          <Item to={{ kind: 'prep' }}>{shared('places.prep')}</Item>
        </ul>
      </Column>
      <Column title={persona.name ?? t('index.you')}>
        {persona.key === 'guest' ? <ul><Item to={{ kind: 'signin' }}>{shared('places.signin')}</Item>{season.registrationOpen && <Item to={{ kind: 'account', tab: 'register' }}>{shared('account.tabs.register')}</Item>}</ul> : (
          <ul>
            <li><PlaceLink to={{ kind: 'account', tab: 'profile' }} className="v1-focus flex items-center gap-2 py-1.5"><PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={26} /><span className="font-semibold text-[15px]">{shared('account.tabs.profile')}</span></PlaceLink></li>
            {tabs.filter((x) => x !== 'profile').map((tab) => <Item key={tab} to={{ kind: 'account', tab }}>{shared(`account.tabs.${tab}`)}</Item>)}
            <Item to={{ kind: 'notifications' }} line={unread ? String(unread) : undefined}>{shared('places.notifications')}</Item>
            {persona.isCaster && <Item to={{ kind: 'caster' }}>{shared('places.caster')}</Item>}
            {persona.isOrganizer && <Item to={{ kind: 'admin' }}>{shared('places.admin')}</Item>}
          </ul>
        )}
      </Column>
    </div>
  );
}

function Found({ query, onFirst }: { query: string; onFirst: (p: Place | null) => void }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const groups = useMemo(() => search(season, query, 8), [season, query]);
  const first = groups[0]?.items[0]?.place ?? null;
  useEffect(() => { onFirst(first); }, [first, onFirst]);
  if (!groups.length) return <p className="py-10 text-[17px]" style={{ color: 'var(--ink-muted)' }}>{t('nothing')}</p>;
  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
      {groups.map((g) => (
        <Column key={g.group} title={g.label}>
          <ul>
            {g.items.map((x) => (
              <li key={x.id}>
                <PlaceLink to={x.place} className="group v1-focus flex items-center gap-2.5 py-1.5 min-w-0">
                  {x.heroId ? <HeroIcon heroId={x.heroId} size={22} /> : x.image !== undefined ? (x.group === 'players' ? <PlayerAvatar player={{ name: x.title, avatar: x.image }} size={22} /> : <TeamCrest team={{ name: x.title, logoUrl: x.image ?? null, tag: null }} size={22} />) : null}
                  <span className="min-w-0"><span className="block truncate font-semibold text-[15px] group-hover:underline underline-offset-4">{x.title}</span>{x.sub && <span className="block truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>{x.sub}</span>}</span>
                </PlaceLink>
              </li>
            ))}
          </ul>
        </Column>
      ))}
    </div>
  );
}

export function Spis() {
  const t = useTranslations('v1');
  const { open, setOpen } = useSpis();
  const nav = useNav();
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(open);
  const input = useRef<HTMLInputElement>(null);
  const first = useRef<Place | null>(null);
  const opener = useRef<Element | null>(null);
  // Mounted while open and while it slides away.
  useEffect(() => {
    if (open) { opener.current = document.activeElement; setShown(true); setQuery(''); const f = requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); return () => cancelAnimationFrame(f); }
    const timer = window.setTimeout(() => setShown(false), 320);
    return () => window.clearTimeout(timer);
  }, [open]);
  // A move closes it.
  const moves = nav.moves;
  const was = useRef(moves);
  useEffect(() => { if (was.current !== moves) { was.current = moves; setOpen(false); } }, [moves, setOpen]);
  if (!shown) return null;
  const close = () => { setOpen(false); if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true }); };
  return (
    <div role="dialog" aria-modal="true" aria-label={t('contents')} className={cn('fixed inset-0 z-[40] flex flex-col v1-spis', open ? 'v1-spis-in' : 'v1-spis-out')}
      style={{ background: 'var(--surface)', color: 'var(--ink)' }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }}>
      <div className="v1-gutter pt-3 sm:pt-5 shrink-0">
        <div className="flex items-center gap-3 pb-2" style={{ borderBottom: '3px solid var(--ink-title)' }}>
          <input ref={input} autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('find')} aria-label={t('find')}
            onKeyDown={(e) => { if (e.key === 'Enter' && first.current) { e.preventDefault(); nav.go(first.current); } }}
            className="flex-1 min-w-0 bg-transparent outline-none font-logik-extended-bold text-[clamp(20px,3vw,44px)] placeholder:opacity-40 py-2" style={{ color: 'var(--ink-title)' }} />
          <button type="button" onClick={close} aria-label={t('close')} className="v1-focus grid place-items-center w-11 h-11 shrink-0"><X className="w-6 h-6" aria-hidden /></button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto nav-scroll v1-gutter pt-5 pb-24">
        {query.trim() ? <Found query={query} onFirst={(p) => { first.current = p; }} /> : <Index />}
      </div>
    </div>
  );
}
