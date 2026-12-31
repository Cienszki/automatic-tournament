'use client';

// Phone 2, "Arkusz": one sheet is the whole navigation. No top bar: the page has the whole height.
// A bar at the bottom names where the visitor is (the place, and the tab of its folder tabs) and holds
// the live state; a tap on it or a swipe up opens the sheet: the logo (Start) and the account at its
// top, every place as a large button, and search at the bottom, nearest the thumb. The sheet is
// dragged down to close. Nothing floats; the folder tabs stay above Terminarz, Tabela and Statystyki.

import { ChevronUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useRef, useState } from 'react';
import { PlaceLink } from '../../../_shared/nav';
import { SponsorLink, SponsorMark, useSponsor } from '../../../_shared/pieces/Sponsor';
import { Dot } from '../../v9-klasyka/Header';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import { AccountTarget, Glyph, LiveTarget, LogoLink, SearchTarget, Sheet, useBarSize, usePhonePlaces, useSwipeUp } from './parts';

function Bottom({ model, tabs }: PhoneBarProps) {
  const t = useTranslations('phone');
  const { places } = usePhonePlaces(model);
  const sponsor = useSponsor();
  const odd = (places.length + (sponsor ? 1 : 0)) % 2;
  const bar = useRef<HTMLDivElement>(null);
  useBarSize(bar, '--v9-bottom');
  const [open, setOpen] = useState(false);
  const swipe = useSwipeUp(() => setOpen(true));
  const here = places.find((p) => p.current);
  const tab = tabs?.[tabs.length - 1]?.tabs.find((x) => x.current);
  const dot = places.some((p) => p.dot);
  return (
    <>
      <div ref={bar} className="v9p-bottom v9p2-bar">
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label={t('open')} className="v9p2-open" {...swipe}>
          {here ? <Glyph entry={{ ...here, dot: false }} /> : <Glyph entry={{ Icon: ChevronUp, dot: false }} />}
          <span className="min-w-0 flex flex-col items-start leading-tight">
            <span className="v9p2-word truncate max-w-full">{here?.label ?? t('places')}</span>
            {tab && <span className="v9p2-sub truncate max-w-full">{tab.title ?? tab.label}</span>}
          </span>
          <span className="relative ml-auto shrink-0"><ChevronUp aria-hidden className="w-5 h-5 opacity-60" />{dot && <Dot className="absolute -top-1 -right-1.5" />}</span>
        </button>
        {sponsor && <SponsorLink sponsor={sponsor} className="v9p2-sponsor"><SponsorMark sponsor={sponsor} size={26} /></SponsorLink>}
        <LiveTarget live={model.live} className="mr-1.5" />
      </div>
      {open && (
        <Sheet label={t('places')} onClose={() => setOpen(false)}
          head={<div className="v9p2-head"><LogoLink /><span className="flex-1" /><AccountTarget /></div>}>
          <ul className="v9p2-grid">
            {places.map((p) => (
              <li key={p.id} className={odd && !sponsor && p === places[places.length - 1] ? 'col-span-2' : undefined}>
                <PlaceLink to={p.place} onClick={() => setOpen(false)} aria-current={p.current ? 'page' : undefined} className="v9p2-place">
                  <Glyph entry={p} size={24} />
                  <span className="min-w-0">{p.label}</span>
                </PlaceLink>
              </li>
            ))}
            {sponsor && (
              <li className={odd ? 'col-span-2' : undefined}>
                <SponsorLink sponsor={sponsor} className="v9p2-place"><span className="v9p-glyph"><SponsorMark sponsor={sponsor} size={26} /></span><span className="min-w-0">{sponsor.name}</span></SponsorLink>
              </li>
            )}
          </ul>
          <div className="px-4 pb-4 pt-1">
            <SearchTarget model={model} className="v9p2-search"><span>{t('search')}</span></SearchTarget>
          </div>
        </Sheet>
      )}
    </>
  );
}

const arkusz: PhoneVariant = { name: 'Arkusz', tabs: 'keep', picker: 74, Bottom };
export default arkusz;
