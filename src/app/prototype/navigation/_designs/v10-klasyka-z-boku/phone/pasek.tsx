'use client';

// Phone 1, "Pasek": the four places every visitor uses most in a bar under the thumb, and a fifth slot
// for the rest. With one place left it stands there itself; with more, "Więcej" opens them in a sheet
// (dragged down to close) and takes the look of the current one when the visitor is in one of them.
// The top bar keeps the logo, the live state, search and the account. Nothing floats; the folder tabs
// stay above Terminarz, Tabela and Statystyki.

import { LayoutGrid } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useRef, useState } from 'react';
import { PlaceLink } from '../../../_shared/nav';
import type { PhoneBarProps, PhoneVariant } from '../../v9-klasyka';
import { barSlots } from './model';
import { Glyph, PlaceRows, Sheet, TopBar, useBarSize, usePhonePlaces, type PhonePlace } from './parts';

function Top({ model }: PhoneBarProps) {
  return <TopBar model={model} />;
}

function Tab({ p }: { p: PhonePlace }) {
  return (
    <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v9p-tab">
      <Glyph entry={p} />
      <span className="v9p-tab-word">{p.label}</span>
    </PlaceLink>
  );
}

function Bottom({ model }: PhoneBarProps) {
  const t = useTranslations('phone');
  const { places } = usePhonePlaces(model);
  const bar = useRef<HTMLElement>(null);
  useBarSize(bar, '--v9-bottom');
  const [open, setOpen] = useState(false);
  const slots = barSlots(places.map((p) => p.id));
  const byId = (id: string) => places.find((p) => p.id === id)!;
  const rest = slots.rest.map(byId);
  const here = rest.find((p) => p.current);
  const cells = slots.main.length + (slots.fifth ? 1 : 0);
  return (
    <>
      <nav ref={bar} aria-label={t('places')} className="v9p-bottom grid" style={{ gridTemplateColumns: `repeat(${cells}, minmax(0, 1fr))` }}>
        {slots.main.map((id) => <Tab key={id} p={byId(id)} />)}
        {slots.fifth === 'more' ? (
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-current={here ? 'page' : undefined} className="v9p-tab">
            <Glyph entry={here ?? { Icon: LayoutGrid, dot: rest.some((p) => p.dot) }} />
            <span className="v9p-tab-word">{here ? here.label : t('more')}</span>
          </button>
        ) : slots.fifth ? <Tab p={byId(slots.fifth)} /> : null}
      </nav>
      {open && <Sheet label={t('more')} onClose={() => setOpen(false)}><PlaceRows places={rest} onPick={() => setOpen(false)} /></Sheet>}
    </>
  );
}

const pasek: PhoneVariant = { name: 'Pasek', tabs: 'keep', picker: 74, Top, Bottom };
export default pasek;
