'use client';

// The phone's HUD: the portrait in the thumb's corner with four abilities on an arc around it; the
// portrait pulled up (or tapped) is a sheet with everything else.

import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useNav } from '../../_shared/nav';
import { AbilityButton, Bars, DARK, Inventory, Portrait, PortraitArt, ShopButton, Squad, StatBlock, YouFrame } from './Hud';
import { Talents } from './Talents';
import type { Unit } from './units';

/** Q above the portrait, then round to the left; the ultimate in the middle of the thumb's sweep. */
const ARC = [98, 128, 190, 159];

export function PhoneHud({ unit, onShop, shopOpen }: { unit: Unit; onShop: () => void; shopOpen: boolean }) {
  const t = useTranslations('v4');
  const [open, setOpen] = useState(false);
  const { moves } = useNav();
  const start = useRef<number | null>(null);
  useEffect(() => { setOpen(false); }, [moves]);
  const four = unit.abilities.slice(0, 4);
  const R = 118;
  return (
    <>
      <span aria-hidden className="hud-plate fixed right-0 bottom-0 z-[21]" />
      <div className="fixed right-3 bottom-5 z-[22]" style={{ ...DARK, width: 84, height: 84 }}>
        {four.map((a, i) => {
          const rad = (ARC[i] * Math.PI) / 180;
          const size = a.ultimate ? 56 : 50;
          const x = 42 + R * Math.cos(rad);
          const y = 42 - R * Math.sin(rad);
          return (
            <React.Fragment key={`${unit.id}:${a.id}`}>
              <div className="hud-deal absolute" style={{ left: x - size / 2, top: y - size / 2, animationDelay: `${i * 35}ms` }}>
                <AbilityButton a={a} size={size} tipSide="left" label={false} />
              </div>
              <span aria-hidden className="hud-deal absolute w-[84px] text-[10.5px] font-semibold leading-tight pointer-events-none [text-shadow:0_1px_2px_#000]"
                style={ARC[i] < 115
                  ? { left: x - 42, top: y - size / 2 - 18, textAlign: 'center', color: 'rgba(241,238,232,.9)', animationDelay: `${i * 35}ms` }
                  : { left: x - size / 2 - 90, top: y - 7, textAlign: 'right', color: 'rgba(241,238,232,.9)', animationDelay: `${i * 35}ms` }}>{a.label}</span>
            </React.Fragment>
          );
        })}
        <button type="button" aria-expanded={open} aria-label={t('more')} onClick={() => setOpen((o) => !o)}
          onPointerDown={(e) => { start.current = e.clientY; }} onPointerUp={(e) => { if (start.current !== null && start.current - e.clientY > 30) setOpen(true); start.current = null; }}
          className="hud-press hud-portrait block rounded-full overflow-hidden" style={{ width: 84, height: 84, touchAction: 'none' }}>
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
