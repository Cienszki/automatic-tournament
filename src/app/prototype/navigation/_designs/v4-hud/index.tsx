'use client';

// v4 HUD: the game's own interface as the site's. The selected unit (the tournament, a team, a
// player, a match) stands in the portrait; its abilities are where you can go from here, on Q W E R
// D F; the inventory holds the last places; statistics are the shop; the tournament's own things
// are the talent tree. Selecting a team gives you that team's abilities.

import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { DesignMessages } from '../../_shared/DesignMessages';
import { useMyTeam } from '../../_shared/context';
import { pathOf } from '../../_shared/places';
import { useEscapeUp, useFocusOnMove, useNav, useShortcuts } from '../../_shared/nav';
import { usePickerCorner } from '../../_shared/picker';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { t as shared } from '../../_shared/text';
import { FieldScreen } from './Field';
import { AbilityButton, Bars, DARK, Inventory, Portrait, ShopButton, Squad, StatBlock, TalentButton, useInventory, YouFrame } from './Hud';
import { PHONE_BAND, PhoneHud } from './Phone';
import { cn } from '@/lib/utils';
import { useIsLight } from '../../_shared/context';
import { pl } from './pl';
import { Scoreboard, TableBoard, useScoreboard } from './Scoreboard';
import { Shop } from './Shop';
import { Talents } from './Talents';
import { useUnit, type Unit } from './units';
import './hud.css';

const OWN_FRAME = new Set(['card-game', 'caster']);

export default function Hud() {
  return <DesignMessages ns="v4" messages={pl}><Frame /></DesignMessages>;
}

function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 899px)');
    const set = () => setNarrow(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return narrow;
}

function Chassis({ unit, shop, setShop, talents, setTalents, light }: { light: boolean; unit: Unit; shop: boolean; setShop: (v: boolean) => void; talents: boolean; setTalents: (v: boolean) => void }) {
  return (
    <div className="hud-zoom fixed inset-x-0 bottom-0 z-[20] flex justify-center pointer-events-none" style={{ height: 'var(--hud-h)' }}>
      <div className="absolute left-4 pointer-events-auto" style={{ bottom: 'calc(var(--hud-h) + 6px)' }}><Squad unit={unit} /></div>
      <div className="hud-chassis pointer-events-auto flex items-end gap-5 pl-7 pr-10 pb-2.5 h-full" style={light ? undefined : DARK}>
        <span aria-hidden className="hud-chassis-bg" />
        <span aria-hidden className="hud-trim" />
        <div className="relative self-center flex flex-col items-center gap-1.5 z-[1]">
          <Portrait unit={unit} size={'calc(var(--hud-h) - 42px)' as unknown as number} />
          <p className="max-w-[200px] truncate font-logik-extended-bold text-[12px] leading-none" style={{ color: 'var(--hud-gold)' }}>{unit.name}</p>
        </div>
        <div className="self-end pb-1 hidden xl:block"><StatBlock unit={unit} /></div>
        <div className="flex flex-col gap-1.5 self-end">
          <div className="flex items-end gap-2">
            <div className="relative mb-6">
              <TalentButton onClick={() => setTalents(!talents)} open={talents} />
              <Talents open={talents} onClose={() => setTalents(false)} className="absolute bottom-full left-0 mb-3 w-[360px]" />
            </div>
            <div key={unit.id} className="flex items-end gap-2">
              {unit.abilities.map((a, i) => <div key={a.id} className="hud-deal" style={{ animationDelay: `${i * 30}ms` }}><AbilityButton a={a} size={a.ultimate ? 'var(--ab-u)' as unknown as number : 'var(--ab)' as unknown as number} /></div>)}
            </div>
          </div>
          <Bars unit={unit} />
        </div>
        <div className="flex items-end gap-3 self-end pb-1">
          <Inventory />
          <div className="flex flex-col items-end gap-2">
            <YouFrame compact />
            <ShopButton onClick={() => setShop(!shop)} open={shop} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** After a move the HUD answers in the input's frame; the screen, which may be heavy, follows after the next paint. */
function Later({ children }: { children: React.ReactNode }) {
  const { moves } = useNav();
  const [ready, setReady] = useState(moves === 0);
  useEffect(() => {
    if (ready) return;
    let timer = 0;
    let g = 0;
    const f = requestAnimationFrame(() => { g = requestAnimationFrame(() => { timer = window.setTimeout(() => setReady(true), 0); }); });
    return () => { cancelAnimationFrame(f); cancelAnimationFrame(g); window.clearTimeout(timer); };
  }, [ready]);
  return ready ? <>{children}</> : null;
}

function Frame() {
  const light = useIsLight();
  const t = useTranslations('v4');
  const nav = useNav();
  const mine = useMyTeam();
  const unit = useUnit();
  const narrow = useNarrow();
  const board = useScoreboard();
  const ref = useFocusOnMove<HTMLElement>();
  const [shop, setShop] = useState(false);
  const [talents, setTalents] = useState(false);
  const [table, setTable] = useState(false);
  const inventory = useInventory();
  useEscapeUp();
  usePickerCorner(narrow ? 'top-left' : 'top-right', 10, 10);
  useEffect(() => { setTalents(false); if (nav.place.kind !== 'stats-page' && nav.place.kind !== 'stats' && nav.place.kind !== 'stats-advanced') setShop(false); }, [nav.moves, nav.place.kind]);
  useEffect(() => {
    const up = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 't') setTable(false); };
    window.addEventListener('keyup', up);
    window.addEventListener('blur', () => setTable(false));
    return () => window.removeEventListener('keyup', up);
  }, []);
  const press = (i: number) => {
    const a = unit.abilities[i];
    if (!a) return;
    if (a.to) nav.go(a.to, { query: a.query });
    else if (a.href) window.open(a.href, '_blank', 'noopener');
  };
  useShortcuts([
    ...unit.abilities.map((a, i) => ({ keys: a.key, label: a.label, run: () => press(i) })),
    { keys: 'b', label: t('keys.shop'), run: () => setShop(!shop) },
    { keys: 'n', label: t('keys.talents'), run: () => setTalents(!talents) },
    { keys: 't', label: t('keys.table'), run: () => setTable(true) },
    ...(mine ? [{ keys: 'F1', label: t('keys.mine'), run: () => nav.go({ kind: 'account', tab: 'matches' }) }] : []),
    ...inventory.slots.map((p, i) => ({ keys: String(i + 1), label: t('keys.slot', { n: i + 1 }), hidden: i > 0, run: () => { if (p) nav.go(p); } })),
    { keys: 'Escape', label: shared('shortcuts.up'), hidden: true, run: () => { nav.up(); } },
  ], [unit.id, shop, talents, mine?.id, inventory.slots.map((p) => (p ? pathOf(p) : '')).join()]);

  if (OWN_FRAME.has(nav.place.kind)) return <main><PlaceScreen place={nav.place} /></main>;
  const top = board ? (narrow ? 46 : 50) : 0;
  return (
    <div className={cn('hud-root', light && 'hud-light')} style={{ ['--ab' as string]: narrow ? '52px' : 'clamp(46px, calc(var(--hud-h) - 96px), 58px)', ['--ab-u' as string]: 'clamp(50px, calc(var(--hud-h) - 90px), 64px)' }}>
      {board && <div className="hud-zoom fixed top-0 left-1/2 -translate-x-1/2 z-[21] max-w-[calc(100vw-124px)] overflow-hidden" style={{ height: top }}><Scoreboard compact={narrow} /></div>}
      <main ref={ref} className="fixed inset-x-0 z-[1] min-h-0" style={{ top: `calc(${top}px * var(--hud-z))`, bottom: narrow ? PHONE_BAND : 'calc(var(--hud-h) * var(--hud-z))' }}>
        <div key={`${pathOf(nav.place)}?${nav.query('tab') ?? ''}`} className="hud-rise h-full min-h-0">
          <Later><FieldScreen place={nav.place} /></Later>
        </div>
      </main>
      {narrow ? <PhoneHud unit={unit} onShop={() => setShop(true)} shopOpen={shop} /> : <Chassis light={light} unit={unit} shop={shop} setShop={setShop} talents={talents} setTalents={setTalents} />}
      <Shop open={shop} onClose={() => setShop(false)} phone={narrow} />
      <TableBoard open={table} />
      <span className="sr-only" aria-live="polite">{unit.name}</span>
    </div>
  );
}

