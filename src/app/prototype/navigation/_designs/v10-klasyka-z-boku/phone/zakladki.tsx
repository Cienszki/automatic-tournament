'use client';

// Phone 4, "Zakładki": the bar under the thumb turns into the current page's own selector. On
// Terminarz, Tabela and Statystyki the folder tabs move from the top of the page down into the bar,
// turned over (open towards the page above them), and the places fold into one button that shows
// where the visitor is and opens every place in a sheet. On the other pages the bar holds the four
// main places beside that button. The top bar keeps the logo, the live state, search and the
// account. Nothing floats.

import { LayoutGrid } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useRef, useState } from 'react';
import { PlaceLink } from '../../../_shared/nav';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import { FolderTabs } from '../../v9-klasyka/FolderTabs';
import { MAIN } from './model';
import { Glyph, PlaceRows, Sheet, TopBar, useBarSize, usePhonePlaces } from './parts';

function Top({ model }: PhoneBarProps) {
  return <TopBar model={model} />;
}

function Bottom({ model, tabs }: PhoneBarProps) {
  const t = useTranslations('phone');
  const { places } = usePhonePlaces(model);
  const bar = useRef<HTMLDivElement>(null);
  useBarSize(bar, '--v9-bottom');
  const [open, setOpen] = useState(false);
  const here = places.find((p) => p.current);
  const rows = tabs?.length ? tabs : null;
  const dot = places.some((p) => p.dot && !MAIN.includes(p.id));
  const button = (
    <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label={t('places')} aria-current={rows && here ? 'page' : undefined} className="v9p4-here">
      {rows && here ? <Glyph entry={{ ...here, dot: here.dot || dot }} /> : <Glyph entry={{ Icon: LayoutGrid, dot }} />}
      <span className="v9p-tab-word">{rows && here ? here.label : t('more')}</span>
    </button>
  );
  return (
    <>
      <div ref={bar} className="v9p-bottom v9p4" data-rows={rows ? rows.length : 0}>
        {rows ? (
          <>
            {rows.length > 1 && <div className="v9p4-row v9p4-sub"><FolderTabs tabs={rows[1].tabs} label={rows[1].label} level={2} /></div>}
            <div className="v9p4-row">{button}<FolderTabs tabs={rows[0].tabs} label={rows[0].label} className="min-w-0 flex-1" /></div>
          </>
        ) : (
          <nav aria-label={t('places')} className="v9p4-row v9p4-places">
            {button}
            {places.filter((p) => MAIN.includes(p.id)).map((p) => (
              <PlaceLink key={p.id} to={p.place} aria-current={p.current ? 'page' : undefined} className="v9p-tab flex-1">
                <Glyph entry={p} />
                <span className="v9p-tab-word">{p.label}</span>
              </PlaceLink>
            ))}
          </nav>
        )}
      </div>
      {open && <Sheet label={t('places')} onClose={() => setOpen(false)}><PlaceRows places={places} onPick={() => setOpen(false)} /></Sheet>}
    </>
  );
}

const zakladki: PhoneVariant = { name: 'Zakładki', tabs: 'own', picker: 74, Top, Bottom };
export default zakladki;
