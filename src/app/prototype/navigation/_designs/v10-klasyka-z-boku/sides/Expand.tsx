'use client';

// Side navigation 10, "Rozwijana": a rail of icons, 64 px. When the pointer rests on it (or the focus
// enters it) it widens over the page into a full column with the words and the current place's
// items, as Linear and Supabase do. The pin keeps it open; unpinned, it closes when the pointer leaves.

import { Pin, PinOff, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { Account, AccountMini, cn, defineSide, HomeLogo, Items, LiveDot, LiveElement, PlaceIcon, PlaceLink, TournamentLogo, type NavigationModel } from '../kit';

function ExpandSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const timer = useRef(0);
  const open = hover || pinned;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setHover(true), 180); };
  const leave = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setHover(false), 200); };
  const live = model.live && (model.live.kind === 'live' || model.live.kind === 'lives');
  return (
    <nav aria-label={t('phone.tabs')} className="relative h-full">
      <div className={cn('v10-expand flex flex-col', open && 'v10-expand-open')} data-open={open ? '' : undefined}
        onPointerEnter={enter} onPointerLeave={leave} onFocus={() => setHover(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false); }}>
        <div className="shrink-0 flex items-center h-16 pl-[14px] pr-3 gap-2">
          {open
            ? <><HomeLogo height={22} className="min-w-0 flex-1" />
                <button type="button" onClick={() => setPinned((x) => !x)} aria-pressed={pinned} title={pinned ? 'Odepnij' : 'Przypnij otwartą'} aria-label={pinned ? 'Odepnij' : 'Przypnij otwartą'} className="v10-icon shrink-0" style={pinned ? { color: 'var(--accent)' } : undefined}>
                  {pinned ? <PinOff className="w-4 h-4" aria-hidden /> : <Pin className="w-4 h-4" aria-hidden />}
                </button></>
            : <PlaceLink to={model.home.place} aria-label={t('words.start')} className="w-9 h-9 grid place-items-center overflow-hidden rounded-lg"><TournamentLogo kind="organizer" height={34} /></PlaceLink>}
        </div>
        <div className="shrink-0 px-3 pb-2">
          <button type="button" onClick={model.search.open} aria-label={t('side.search')} className="v10-search !px-[11px]"><Search className="w-4 h-4 shrink-0" aria-hidden />{open && <><span className="flex-1 text-left whitespace-nowrap">{t('side.search')}</span><kbd className="v10-key">/</kbd></>}</button>
        </div>
        <ul className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-noscroll px-3 grid content-start gap-0.5">
          {model.places.map((p) => (
            <li key={p.id}>
              <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} title={open ? undefined : p.label} className="v10-place !px-[10px] whitespace-nowrap">
                <PlaceIcon entry={p} />
                {open && <span className="min-w-0 flex-1 truncate">{p.label}</span>}
              </PlaceLink>
              {open && p.current && p.items.length > 0 && <div className="v10-nested !ml-[19px]"><Items entry={p} /></div>}
            </li>
          ))}
        </ul>
        <div className="v10-bottom shrink-0 grid gap-2 py-3 px-3">
          {open
            ? <LiveElement live={model.live} align="beside" className="w-full justify-center" />
            : live && <span className="grid place-items-center h-6" title={t('live.now')}><LiveDot /></span>}
          {open ? <Account align="beside" wide /> : <AccountMini />}
        </div>
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Rozwijana', width: 64, folded: 64, Component: ExpandSide });
