'use client';

// Side navigation 6, "Oś sezonu": the column is organised along the season. On top, a vertical
// timeline of its stages (Zapisy, Losowanie, the Swiss rounds or the groups, Playoffy, Finał) with
// their dates and "tu jesteśmy"; each stage opens its place (its first round in Terminarz), and the
// stage on now shows its rounds as chips. The places sit below as a compact list.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { Account, cn, defineSide, HomeLogo, LiveElement, PlaceIcon, PlaceLink, StepMark, stepDates, stepPlace, stepsOf, stepUnits, useNav, useSeason, useStepName, type NavigationModel } from '../kit';

function TimelineSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const nav = useNav();
  const steps = stepsOf(season);
  const name = useStepName();
  const unitHere = nav.place.kind === 'schedule' ? nav.place.unit ?? null : null;
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list flex flex-col">
      <div className="shrink-0 flex items-center gap-2 h-16 pl-5 pr-3">
        <HomeLogo height={22} className="min-w-0 flex-1" />
        <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10-icon"><Search className="w-4 h-4" aria-hidden /></button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto nav-scroll px-4 pb-3">
        <p className="v10-sub-head px-1">Sezon</p>
        <ol className="v10-axis">
          {steps.map((s) => {
            const units = s.state === 'now' && s.kind !== 'final' ? stepUnits(season, s) : [];
            return (
              <li key={s.id} data-state={s.state} className="v10-axis-step">
                <StepMark state={s.state} />
                <PlaceLink to={stepPlace(season, s)} className="v10-axis-link" aria-current={s.state === 'now' ? 'step' : undefined}>
                  <span className="block font-logik-extended-bold uppercase text-[12.5px] tracking-[0.06em] leading-tight">{name(s)}</span>
                  <span className="block mt-0.5 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {stepDates(season, s)}
                    {s.state === 'now' && <span className="ml-2 font-semibold" style={{ color: 'var(--mark)' }}>tu jesteśmy</span>}
                  </span>
                </PlaceLink>
                {units.length > 1 && (
                  <div className="flex flex-wrap gap-1 mt-1.5 mb-1">
                    {units.map((u) => (
                      <PlaceLink key={u.key} to={u.place} title={u.label} aria-current={u.key === unitHere ? 'page' : undefined}
                        className={cn('v10-chip !h-7 min-w-[36px] px-1.5 relative', u.matches.length > 0 && u.matches.every((m) => m.status === 'done' || m.status === 'bye') && 'v10-chip-done')}>
                        <span className="font-logik-extended-bold tabular-nums text-[11.5px] leading-none">{u.short}</span>
                        {u.matches.some((m) => m.status === 'live') && <span aria-hidden className="nav-live-dot absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
                      </PlaceLink>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <p className="v10-sub-head px-1 mt-5">Miejsca</p>
        <ul className="grid grid-cols-2 gap-1">
          {model.places.map((p) => (
            <li key={p.id}>
              <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-sub !min-h-[34px]">
                <PlaceIcon entry={p} size={15} /><span className="min-w-0 flex-1 truncate">{p.label}</span>
              </PlaceLink>
            </li>
          ))}
        </ul>
      </div>
      <div className="v10-bottom shrink-0 grid gap-2 py-3 px-4">
        <LiveElement live={model.live} align="beside" className="w-full justify-center" />
        <Account align="beside" wide />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Oś sezonu', width: 296, folded: 296, Component: TimelineSide });
