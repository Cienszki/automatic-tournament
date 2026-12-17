'use client';

// Side navigation 11, "Szuflada": the page takes the whole width. A thin strip on the left edge holds
// the menu button, the logo mark and the live dot. The button slides a large drawer over the page,
// with a dimmed backdrop: the places as big words, each with its items in a column under it, and
// search and the account. Escape, the backdrop or a move closes it.

import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { Account, defineSide, HomeLogo, ItemRows, LiveDot, LiveElement, livePlace, PlaceIcon, PlaceLink, RoundChips, TournamentLogo, type NavEntry, type NavigationModel } from '../kit';

const MAX = 10;

function Column({ entry }: { entry: NavEntry }) {
  const items = entry.items;
  return (
    <section className="min-w-0">
      <PlaceLink to={entry.place} aria-current={entry.current ? 'page' : undefined} className="v10-drawer-word">
        <PlaceIcon entry={entry} size={22} />
        <span className="truncate">{entry.label}</span>
      </PlaceLink>
      {entry.id === 'schedule' && items.length > 0 && <RoundChips items={items} cols={5} />}
      {entry.id !== 'schedule' && items.length > 0 && (
        <>
          <ItemRows items={items.slice(0, MAX)} open="none" />
          {items.length > MAX && <PlaceLink to={entry.place} className="v10-sub opacity-80">Wszystkie ({items.length}) →</PlaceLink>}
        </>
      )}
    </section>
  );
}

function DrawerSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { setOpen(false); }, [model.here]);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); button.current?.focus(); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [open]);
  const live = model.live;
  const lit = live && (live.kind === 'live' || live.kind === 'lives');
  const to = live ? livePlace(live) : null;
  const withItems = model.places.filter((p) => p.items.length);
  const without = model.places.filter((p) => !p.items.length);
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list h-full flex flex-col items-center py-3 gap-3">
      <button ref={button} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Menu" title="Menu" className="v10-icon !w-10 !h-10"><Menu className="w-5 h-5" aria-hidden /></button>
      <PlaceLink to={model.home.place} aria-label={t('words.start')} className="w-9 h-9 grid place-items-center overflow-hidden rounded-lg"><TournamentLogo kind="organizer" height={34} /></PlaceLink>
      <span className="flex-1" />
      {lit && (to ? <PlaceLink to={to} title={t('live.now')} className="grid place-items-center w-9 h-9"><LiveDot /></PlaceLink> : <button type="button" onClick={() => setOpen(true)} title={t('live.now')} className="grid place-items-center w-9 h-9"><LiveDot /></button>)}
      {open && (
        <>
          <div className="v10-drawer-back" onClick={() => setOpen(false)} aria-hidden />
          <div ref={panel} role="dialog" aria-modal="true" aria-label="Menu" className="v10-drawer">
            <div className="flex items-center gap-4 px-10 h-20 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
              <HomeLogo height={30} />
              <button type="button" onClick={() => { setOpen(false); model.search.open(); }} className="v10-search !h-11 max-w-[420px] flex-1 ml-6"><Search className="w-4 h-4" aria-hidden /><span className="flex-1 text-left">{t('side.search')}</span><kbd className="v10-key">/</kbd></button>
              <span className="flex-1" />
              <LiveElement live={model.live} />
              <Account align="right" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij" title="Zamknij (Esc)" className="v10-icon !w-10 !h-10"><X className="w-5 h-5" aria-hidden /></button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto nav-scroll px-10 py-8">
              <div className="grid gap-x-10 gap-y-8" style={{ gridTemplateColumns: `repeat(${Math.max(1, withItems.length)}, minmax(0, 1fr))` }}>
                {withItems.map((p) => <Column key={p.id} entry={p} />)}
              </div>
              {without.length > 0 && (
                <div className="flex flex-wrap gap-x-10 gap-y-3 mt-10 pt-8" style={{ borderTop: '1px solid var(--line)' }}>
                  {without.map((p) => <Column key={p.id} entry={p} />)}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </nav>
  );
}

export default defineSide({ name: 'Szuflada', width: 56, folded: 56, Component: DrawerSide });
