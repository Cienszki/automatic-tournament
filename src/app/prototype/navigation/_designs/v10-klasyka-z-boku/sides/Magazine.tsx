'use client';

// Side navigation 8, "Magazyn": editorial. Big uppercase words numbered 01 to 0N, no icons, generous
// space, a thick accent bar on the current one. The items stay hidden, except one small line of the
// current place's items under its word.

import { useTranslations } from 'next-intl';
import React from 'react';
import { Account, cn, defineSide, HomeLogo, LiveElement, PlaceLink, type NavigationModel } from '../kit';

const MAX = 9;

function MagazineSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list v10-mag flex flex-col">
      <div className="shrink-0 px-8 pt-8 pb-6"><HomeLogo height={26} /></div>
      <ol className="flex-1 min-h-0 overflow-y-auto nav-noscroll px-8 grid content-start gap-5">
        {model.places.map((p, i) => {
          const items = p.current ? p.items : [];
          return (
            <li key={p.id} className="v10-mag-item" data-current={p.current ? '' : undefined}>
              <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-mag-word">
                <span className="v10-mag-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex items-center gap-2">{p.label}{p.dot && <span aria-hidden className="w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />}</span>
              </PlaceLink>
              {items.length > 0 && (
                <p className="v10-mag-line">
                  {items.slice(0, MAX).map((x, j) => (
                    <React.Fragment key={x.key}>
                      {j > 0 && <span aria-hidden className="opacity-40"> · </span>}
                      <PlaceLink to={x.place} aria-current={x.current ? 'page' : undefined} className={cn('hover:underline underline-offset-4', x.current && 'font-bold')} style={x.current ? { color: 'var(--ink-heading)' } : undefined}>{x.short ?? x.label}</PlaceLink>
                    </React.Fragment>
                  ))}
                  {items.length > MAX && <span className="opacity-60"> · +{items.length - MAX}</span>}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="shrink-0 grid gap-3 px-8 py-6">
        <button type="button" onClick={model.search.open} className="v10-mag-search">Szukaj <span className="opacity-50">/</span></button>
        <LiveElement live={model.live} align="beside" className="justify-self-start" />
        <Account align="beside" wide />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Magazyn', width: 340, folded: 340, Component: MagazineSide });
