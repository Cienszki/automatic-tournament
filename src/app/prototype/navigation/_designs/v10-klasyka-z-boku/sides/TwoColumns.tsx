'use client';

// Side navigation 5, "Dwie kolumny": a thin rail like Discord's (the logo on top, the places as round
// icons that square off when chosen, a pill beside the current one, a dot where something waits) and
// a second column, always open, with the current place's own items under its name. On Start, which
// has no items, the second column shows the places in words.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { Account, cn, defineSide, Dot, Items, LiveElement, PlaceIcon, PlaceLink, TournamentLogo, type NavigationModel } from '../kit';

function TwoColumnsSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const entry = model.places.find((p) => p.current && p.items.length) ?? null;
  const heading = model.places.find((p) => p.current)?.label ?? t('words.start');
  return (
    <nav aria-label={t('phone.tabs')} className="h-full flex" style={{ borderRight: '1px solid var(--line)' }}>
      <div className="v10-guild-rail h-full w-[72px] shrink-0 flex flex-col items-center gap-2 py-3">
        <PlaceLink to={model.home.place} aria-label={t('words.start')} title={t('words.start')} aria-current={model.home.current ? 'page' : undefined} className="v10-guild v10-guild-home">
          <TournamentLogo kind="organizer" height={48} className="rounded-[inherit]" />
        </PlaceLink>
        <span aria-hidden className="w-8 h-[2px] rounded-full my-1" style={{ background: 'var(--line-strong)' }} />
        <ul className="flex-1 min-h-0 overflow-y-auto nav-noscroll grid content-start justify-items-center gap-2 w-full">
          {model.places.map((p) => (
            <li key={p.id} className="relative w-full grid justify-items-center">
              <span aria-hidden className={cn('v10-guild-pill', p.current && 'v10-guild-pill-on')} />
              <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} title={`${p.label} (${p.key})`} className="v10-guild">
                <PlaceIcon entry={p} size={20} />
              </PlaceLink>
            </li>
          ))}
          <li className="w-full grid justify-items-center">
            <button type="button" onClick={model.search.open} title={`${t('side.search')} (/)`} aria-label={t('side.search')} className="v10-guild v10-guild-quiet"><Search className="w-5 h-5" aria-hidden /></button>
          </li>
        </ul>
        <Account align="beside" />
      </div>
      <div className="v10-list flex-1 min-w-0 flex flex-col" style={{ borderRight: 0 }}>
        <div className="shrink-0 h-14 flex items-center px-4" style={{ borderBottom: '1px solid var(--line)', boxShadow: '0 1px 0 rgba(0,0,0,.15)' }}>
          <h2 className="font-logik-extended-bold uppercase tracking-[0.06em] text-[14px] truncate" style={{ color: 'var(--ink-heading)' }}>{heading}</h2>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto nav-scroll px-3 py-3">
          {entry
            ? <Items entry={entry} cols={3} />
            : (
              <ul className="grid gap-0.5">
                {model.places.map((p) => (
                  <li key={p.id}><PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-sub"><span className="text-[15px] leading-none opacity-60">#</span><span className="flex-1">{p.label}</span>{p.dot && <Dot />}</PlaceLink></li>
                ))}
              </ul>
            )}
        </div>
        {model.live && <div className="v10-bottom shrink-0 p-3"><LiveElement live={model.live} align="beside" className="w-full justify-center" /></div>}
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Dwie kolumny', width: 312, folded: 312, Component: TwoColumnsSide });
