'use client';

// Side navigation 19, "Pionowe słowa" (WP-74): no icons. The places are words written upright in a
// narrow rail, reading bottom-up. The hovered word turns flat about its own first letter, which stays
// where it was; only that word turns. Search, the live element and the account keep their slots.

import { useTranslations } from 'next-intl';
import React from 'react';
import { defineSide, PlaceLink, RailAccount, RailLive, RailMark, railPlaces, RailSearch, type NavigationModel } from '../kit';

function VerticalSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  return (
    <nav aria-label={t('phone.tabs')} className="relative h-full">
      <div className="v10r v10r-items">
        <RailMark model={model} morph="hover" />
        <RailSearch model={model} />
        <div className="v10r-vlist">
          {railPlaces(model).map((p) => (
            <PlaceLink key={p.id} to={p.place} aria-current={p.current ? 'page' : undefined} aria-label={p.label} className="v10r-vword">
              <span aria-hidden className="v10r-vsize">{p.label}</span>
              <span aria-hidden className="v10r-vtext">{p.label}</span>
              <span aria-hidden className="v10r-vanchor" data-rail-icon={p.id} />
            </PlaceLink>
          ))}
        </div>
        <div className="v10r-bottom">
          <RailLive model={model} />
          <RailAccount model={model} />
        </div>
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Pionowe słowa', width: 64, folded: 64, selectors: true, Component: VerticalSide });
