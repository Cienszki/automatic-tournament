'use client';

// Kolumny on a phone: one column at a time. Under the thumb, the trail of names it came through
// (one tap goes back to any), the tournament's mark that opens the first column, and the visitor.
// A swipe to the right closes the column.

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useNotifications, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { samePlace } from '../../_shared/places';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import { t as shared } from '../../_shared/text';
import { Body, columnName } from './Column';
import { NowBlock, Root, RootScope } from './Root';
import { useSections } from './sections';
import { ColumnScope, useColumns } from './state';

function Sections() {
  const sections = useSections();
  return (
    <RootScope>
      <ul className="pb-2">
        {sections.slice(1).map((s) => (
          <li key={s.place.kind}>
            <PlaceLink to={s.place} className="kol-row flex items-center gap-4 px-4 min-h-[60px]" style={{ borderBottom: '1px solid var(--line)' }}>
              <s.Icon className="kol-ico w-5 h-5 shrink-0" />
              <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{s.title}</span>{s.line && <span className="flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{s.live && <LiveDot className="w-1.5 h-1.5" />}<span className="truncate">{s.line}</span></span>}</span>
              <ChevronRight className="w-4 h-4 opacity-40" aria-hidden />
            </PlaceLink>
          </li>
        ))}
      </ul>
    </RootScope>
  );
}

export function Phone() {
  const t = useTranslations('v3');
  const nav = useNav();
  const season = useSeason();
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  const c = useColumns();
  const reduced = useReducedMotion();
  const { places } = c.trail;
  const last = places.length - 1;
  const here = places[last];
  const menu = nav.query('menu') === '1';
  const live = season.liveMatch;
  const start = here.kind === 'start';
  const body = useRef<HTMLDivElement>(null);
  const crumbs = useRef<HTMLDivElement>(null);
  const [filter] = useState('');

  useShortcuts([{ keys: 'Escape', label: t('keys.close'), run: () => { if (menu) nav.setQuery({ menu: null }); else if (!start) c.closeAt(last); } }], [menu, start, last]);

  // The newest crumb stays in view.
  useEffect(() => { const el = crumbs.current; if (el) el.scrollLeft = el.scrollWidth; }, [places]);

  // A new column comes in from the right, a closed one leaves the previous one in place.
  useEffect(() => {
    if (reduced || nav.moves === 0 || !body.current) return;
    const deeper = nav.direction === 'deeper' || nav.direction === 'across' || nav.direction === 'forward';
    body.current.animate([{ transform: `translateX(${deeper ? 48 : -48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }, [nav.moves, nav.direction, reduced]);

  // Swipe right: the column follows the thumb and closes past a third of the screen.
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== 'touch' || start) return; drag.current = { x: e.clientX, y: e.clientY, on: false }; };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !body.current) return;
    const dx = e.clientX - d.x;
    if (!d.on && Math.abs(e.clientY - d.y) > 12) { drag.current = null; return; }
    if (!d.on && dx > 14 && !(e.target as HTMLElement).closest('.overflow-x-auto, [class*="overflow-x-auto"]')) d.on = true;
    if (d.on) body.current.style.transform = `translateX(${Math.max(0, dx)}px)`;
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on || !body.current) return;
    const dx = e.clientX - d.x;
    body.current.style.transform = '';
    if (dx > window.innerWidth / 3) c.closeAt(last);
  };

  const name = columnName(season, here);
  const onLive = live && here.kind === 'match' && samePlace(here, live.place);

  return (
    <div className="kol fixed inset-0 flex flex-col">
      <header className="kol-ruler shrink-0 h-[52px] flex items-center gap-2 pl-4 pr-[60px]">
        {start ? <TournamentLogo kind="inline" height={28} className="max-w-[220px]" /> : <h2 data-screen-title tabIndex={-1} className="kol-title flex-1 min-w-0 truncate">{name}</h2>}
      </header>
      <main className="flex-1 min-h-0 relative overflow-hidden" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div ref={body} key={c.trail.places.map((p) => p.kind).join()} className="h-full">
          <ColumnScope index={last}>
            {start ? (
              <div className="h-full overflow-y-auto overflow-x-hidden nav-scroll">
                <div className="h-[60dvh] min-h-[340px]"><Body place={here} width={390} filter={filter} teamOnLeft={false} /></div>
                <NowBlock className="mx-3 my-3" />
                <Sections />
              </div>
            ) : <Body place={here} width={390} filter={filter} teamOnLeft={false} />}
          </ColumnScope>
        </div>
      </main>
      {live && !onLive && (
        <PlaceLink to={live.place} className="kol-bar shrink-0 flex items-center gap-2.5 px-4 h-[44px]" onClick={(e) => { e.preventDefault(); c.openFrom(-1, live.place); }}>
          <LiveDot /><TeamCrest team={season.team(live.a)} size={22} /><span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{season.team(live.a)?.name} <span className="font-logik-extended-bold tabular-nums" style={{ color: 'var(--ink-heading)' }}>{live.scoreA}:{live.scoreB}</span> {season.team(live.b)?.name}</span><TeamCrest team={season.team(live.b)} size={22} />
        </PlaceLink>
      )}
      <nav aria-label={t('sections')} className="kol-bar shrink-0 h-[60px] flex items-stretch" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <button type="button" aria-label={t('sections')} aria-expanded={menu} onClick={() => nav.setQuery({ menu: menu ? null : '1' }, { push: !menu })} className="w-[60px] shrink-0 grid place-items-center" style={{ borderRight: '1px solid var(--line)' }}>
          <TournamentLogo kind="organizer" height={30} className="rounded-full" />
        </button>
        <div ref={crumbs} className="flex-1 min-w-0 flex items-stretch overflow-x-auto nav-noscroll">
          {places.map((p, i) => (
            <a key={i} href={c.hrefOfColumn(i)} aria-current={i === last ? 'page' : undefined} onClick={(e) => { e.preventDefault(); if (i < last) c.cutAt(i); }}
              className="kol-crumb shrink-0 max-w-[60vw] flex items-center gap-2 px-3.5 text-[14px] font-semibold" style={{ borderRight: '1px solid var(--line)' }}>
              {p.kind === 'team' && <TeamCrest team={season.team(p.id)} size={20} />}
              <span className="truncate">{columnName(season, p)}</span>
            </a>
          ))}
        </div>
        <PlaceLink to={persona.key === 'guest' ? { kind: 'signin' } : persona.team ? { kind: 'account', tab: season.drawn ? 'matches' : 'roster' } : { kind: 'account', tab: 'profile' }}
          aria-label={persona.name ?? t('signIn')} className="relative w-[60px] shrink-0 grid place-items-center" style={{ borderLeft: '1px solid var(--line)' }}
          onClick={(e) => { e.preventDefault(); c.openFrom(-1, persona.key === 'guest' ? { kind: 'signin' } : persona.team ? { kind: 'account', tab: season.drawn ? 'matches' : 'roster' } : { kind: 'account', tab: 'profile' }); }}>
          {persona.team ? <TeamCrest team={persona.team} size={30} /> : <PlayerAvatar player={{ name: persona.name ?? '?', avatar: persona.avatar }} size={30} />}
          {unread > 0 && <span className="absolute top-2 right-2 min-w-4 h-4 px-1 rounded-full grid place-items-center text-[10px] font-bold text-white" style={{ background: 'var(--accent)' }}>{unread}</span>}
        </PlaceLink>
      </nav>
      {menu && (
        <div className="kol-sheet fixed inset-0 z-[5] flex flex-col nav-in" role="dialog" aria-modal="true" aria-label={t('sections')}>
          <div className="flex-1 min-h-0"><Root /></div>
          <button type="button" onClick={() => nav.setQuery({ menu: null })} className="kol-bar shrink-0 h-[56px] flex items-center justify-center gap-2 text-[15px] font-semibold">
            {shared('common.close')}
          </button>
        </div>
      )}
    </div>
  );
}
