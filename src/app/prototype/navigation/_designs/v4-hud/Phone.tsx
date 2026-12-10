'use client';

// The phone's HUD: a band at the bottom with the unit's name and bars, the ultimate and the
// portrait in the thumb's corner. A tap on the portrait fans the other abilities out on an arc
// around it; pulling it up (or "Wszystko") opens a sheet with everything else.

import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useNav } from '../../_shared/nav';
import { AbilityButton, Bars, DARK, Inventory, Portrait, PortraitArt, ShopButton, Squad, StatBlock, YouFrame } from './Hud';
import { Talents } from './Talents';
import type { Unit } from './units';

/** The other abilities, from above the portrait round to its left. */
const ARC = [96, 124, 152, 180];
/** Height of the band; the field above ends here. */
export const PHONE_BAND = 96;

export function PhoneHud({ unit, onShop, shopOpen }: { unit: Unit; onShop: () => void; shopOpen: boolean }) {
  const t = useTranslations('v4');
  const [open, setOpen] = useState(false);
  const [fan, setFan] = useState(false);
  const { moves } = useNav();
  const start = useRef<number | null>(null);
  useEffect(() => { setOpen(false); setFan(false); }, [moves]);
  const ult = unit.abilities.find((a) => a.ultimate) ?? null;
  const rest = unit.abilities.filter((a) => a !== ult).slice(0, 4);
  const R = 122;
  return (
    <>
      <div className="hud-band fixed inset-x-0 bottom-0 z-[21] flex items-center gap-3 pl-4" style={{ height: PHONE_BAND, paddingRight: 104 + (ult ? 70 : 0) }}>
        <div className="min-w-0 flex-1">
          <p className="truncate font-logik-extended-bold text-[15px] leading-tight" style={{ color: 'var(--ink-title)' }}>{unit.name}</p>
          <div className="mt-1.5 max-w-[220px]"><Bars unit={unit} /></div>
        </div>
      </div>
      {fan && <button type="button" aria-label={t('shop.close')} className="fixed inset-0 z-[21] cursor-default" onClick={() => setFan(false)} />}
      {fan && <span aria-hidden className="hud-plate fixed right-0 bottom-0 z-[21]" />}
      {ult && (
        <div className="fixed z-[22] bottom-[10px]" style={{ right: 104 }}>
          <AbilityButton a={ult} size={52} tipSide="left" />
        </div>
      )}
      <div className="fixed right-3 bottom-3 z-[22]" style={{ ...DARK, width: 80, height: 80 }}>
        {fan && rest.map((a, i) => {
          const rad = (ARC[i] * Math.PI) / 180;
          const size = 50;
          const x = 40 + R * Math.cos(rad);
          const y = 40 - R * Math.sin(rad);
          return (
            <React.Fragment key={`${unit.id}:${a.id}`}>
              <div className="hud-deal absolute" style={{ left: x - size / 2, top: y - size / 2, animationDelay: `${i * 35}ms` }}>
                <AbilityButton a={a} size={size} tipSide="left" label={false} />
              </div>
              <span aria-hidden className="hud-deal absolute w-[84px] text-[10.5px] font-semibold leading-tight pointer-events-none"
                style={ARC[i] < 115
                  ? { left: x - 42, top: y - size / 2 - 17, textAlign: 'center', animationDelay: `${i * 35}ms` }
                  : { left: x - size / 2 - 90, top: y - 7, textAlign: 'right', animationDelay: `${i * 35}ms` }}>{a.label}</span>
            </React.Fragment>
          );
        })}
        {fan && (
          <button type="button" onClick={() => { setFan(false); setOpen(true); }} className="hud-deal hud-btn absolute h-9 px-3 text-[12px] font-bold whitespace-nowrap" style={{ right: 0, top: -R - 70, animationDelay: '140ms' }}>{t('more')}</button>
        )}
        <button type="button" aria-expanded={fan} aria-label={unit.name} onClick={() => setFan((o) => !o)}
          onPointerDown={(e) => { start.current = e.clientY; }} onPointerUp={(e) => { if (start.current !== null && start.current - e.clientY > 30) { setFan(false); setOpen(true); } start.current = null; }}
          className="hud-press hud-portrait relative block rounded-full overflow-hidden" style={{ width: 80, height: 80, touchAction: 'none' }}>
          <span key={unit.id} className="hud-flip relative block h-full w-full"><PortraitArt unit={unit} /></span>
        </button>
      </div>
      <div role="dialog" aria-label={unit.name} aria-hidden={!open} ref={(el) => { if (el) el.inert = !open; }}
        className={`hud-sheet fixed inset-x-0 bottom-0 z-[30] max-h-[86dvh] overflow-y-auto nav-scroll px-4 pt-3 pb-8 ${open ? '' : 'hud-sheet-closed'}`} style={DARK}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); } }}>
        <button type="button" onClick={() => setOpen(false)} aria-label={t('shop.close')} className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-white/30" />
        <div className="flex items-center gap-4">
          <Portrait unit={unit} size={72} />
          <div className="min-w-0 flex-1">
            <p className="font-logik-extended-bold text-[19px] truncate">{unit.name}</p>
            <div className="mt-1"><Bars unit={unit} /></div>
          </div>
        </div>
        <Squad unit={unit} className="mt-3" />
        <ul className="mt-4 grid grid-cols-4 gap-3 justify-items-center">
          {unit.abilities.map((a) => <li key={a.id}><AbilityButton a={a} size={62} /></li>)}
        </ul>
        <div className="mt-5 flex items-start justify-between gap-4">
          <StatBlock unit={unit} />
          <Inventory cols={3} w={58} />
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <YouFrame compact />
          <ShopButton onClick={() => { setOpen(false); onShop(); }} open={shopOpen} />
        </div>
        <div className="mt-5"><Talents open onClose={() => setOpen(false)} /></div>
      </div>
    </>
  );
}
