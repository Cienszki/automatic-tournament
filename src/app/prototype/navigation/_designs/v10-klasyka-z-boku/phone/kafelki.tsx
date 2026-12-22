'use client';

// Phone 5, "Kafelki (pływa)": the one version whose control floats over the page. A round button in
// the bottom right corner, under the thumb, opens a home screen of places: every place a large tile,
// Terminarz's with the live match or the next one, the account and search at the bottom. The button
// turns into the close; a swipe down closes the screen too. The top bar keeps only the logo and the
// live state; the folder tabs stay. The page ends with room for the button, so its last row can
// scroll out from under it.

import { LayoutGrid, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { PlaceLink } from '../../../_shared/nav';
import { TournamentLogo } from '../../../_shared/pieces/links';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import { Dot } from '../../v9-klasyka/Header';
import { inkOn } from './model';
import { AccountTarget, Glyph, SearchTarget, Sheet, TopBar, useLiveWords, usePhonePlaces, type PhonePlace } from './parts';

function Top({ model }: PhoneBarProps) {
  return <TopBar model={model} tools={false} />;
}

function Tile({ p, live, onPick }: { p: PhonePlace; live: { on: boolean; text: string } | null; onPick: () => void }) {
  return (
    <PlaceLink to={p.place} onClick={onPick} aria-current={p.current ? 'page' : undefined} className="v9p5-tile">
      <Glyph entry={p} size={26} />
      <span className="v9p5-word">{p.label}</span>
      {live && <span className="v9p5-fact" data-live={live.on ? '' : undefined}>{live.text}</span>}
    </PlaceLink>
  );
}

function Bottom({ model }: PhoneBarProps) {
  const t = useTranslations('phone');
  const { places } = usePhonePlaces(model);
  const [open, setOpen] = useState(false);
  const live = useLiveWords(model.live);
  const dot = places.some((p) => p.dot) || model.account.dot;
  const close = () => setOpen(false);
  // The icon in white, or near black on a light accent: whichever reads on the organizer's colour.
  const fab = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const el = fab.current;
    if (el) el.style.setProperty('--v9p-on-accent', inkOn(getComputedStyle(el).backgroundColor));
  });
  return (
    <>
      {open && (
        <Sheet full label={t('places')} onClose={close} className="v9p5-home">
          <div className="v9p5-brand"><TournamentLogo height={34} className="max-w-full" /></div>
          <nav aria-label={t('places')}>
            <ul className="v9p5-grid">
              {places.map((p) => <li key={p.id}><Tile p={p} live={p.id === 'schedule' ? live : null} onPick={close} /></li>)}
            </ul>
          </nav>
          <div className="v9p5-foot">
            <AccountTarget className="v9p5-account" />
            <SearchTarget model={model} className="v9p5-search"><span>{t('search')}</span></SearchTarget>
          </div>
        </Sheet>
      )}
      <button ref={fab} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? t('close') : t('open')} className="v9p5-fab">
        {open ? <X className="w-6 h-6" aria-hidden /> : <LayoutGrid className="w-6 h-6" aria-hidden />}
        {!open && dot && <Dot className="absolute top-1.5 right-1.5" />}
      </button>
    </>
  );
}

const kafelki: PhoneVariant = { name: 'Kafelki (pływa)', tabs: 'keep', picker: 84, Top, Bottom };
export default kafelki;
