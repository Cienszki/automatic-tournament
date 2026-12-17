'use client';

// Side navigation 3, "Dok": a floating, rounded, glassy panel with a gap from the window's edges, so
// the page shows around it. Icons and words; the current place's items open as an accordion under
// it, and the chevron of any other place opens that one instead (one open at a time).

import { ChevronDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { Account, cn, defineSide, HomeLogo, Items, LiveElement, PlaceIcon, PlaceLink, type NavigationModel, type Word } from '../kit';

function DockSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const [open, setOpen] = useState<Word | null>(model.current);
  const current = model.current;
  useEffect(() => { setOpen(current); }, [current]);
  return (
    <nav aria-label={t('phone.tabs')} className="h-full p-3">
      <div className="v10-dock h-full flex flex-col">
        <div className="shrink-0 flex items-center h-16 px-5"><HomeLogo height={24} /></div>
        <div className="shrink-0 px-4 pb-3">
          <button type="button" onClick={model.search.open} className="v10-search"><Search className="w-4 h-4" aria-hidden /><span className="flex-1 text-left">{t('side.search')}</span><kbd className="v10-key">/</kbd></button>
        </div>
        <ul className="flex-1 min-h-0 overflow-y-auto nav-noscroll px-3 grid content-start gap-0.5">
          {model.places.map((p) => {
            const shown = open === p.id && p.items.length > 0;
            return (
              <li key={p.id} className={cn('v10-dock-row', shown && 'v10-dock-open')}>
                <div className="flex items-center">
                  <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-place flex-1 min-w-0">
                    <PlaceIcon entry={p} />
                    <span className="min-w-0 flex-1 truncate">{p.label}</span>
                  </PlaceLink>
                  {p.items.length > 0 && (
                    <button type="button" aria-expanded={shown} aria-label={`${p.label}: ${shown ? 'zwiń' : 'rozwiń'}`} onClick={() => setOpen(shown ? null : p.id)} className="v10-icon shrink-0 ml-1">
                      <ChevronDown className={cn('w-4 h-4 transition-transform', shown && 'rotate-180')} aria-hidden />
                    </button>
                  )}
                </div>
                {shown && <div className="v10-dock-items"><Items entry={p} /></div>}
              </li>
            );
          })}
        </ul>
        <div className="shrink-0 grid gap-2 p-3 m-2 rounded-xl" style={{ background: 'color-mix(in srgb, var(--ink) 5%, transparent)' }}>
          <LiveElement live={model.live} align="beside" className="w-full justify-center" />
          <Account align="beside" wide />
        </div>
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Dok', width: 296, folded: 296, Component: DockSide });
