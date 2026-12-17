'use client';

// Side navigation 2, "Szyna": a narrow rail of icons with their words under them. A place's own items
// (rounds, teams, groups, stats categories) open in a panel beside the rail when the pointer or the
// focus rests on it, and the current place's panel opens with the arrow key. Folded, only the icons.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { Account, defineSide, Dot, HomeLogo, LiveElement, PlaceLink, TeamCrest, type NavEntry, type NavigationModel, type NavItem } from '../kit';

function Item({ x }: { x: NavItem }) {
  return (
    <li>
      <PlaceLink to={x.place} aria-current={x.current ? 'page' : undefined} className="v10-sub">
        {x.team !== undefined && <TeamCrest team={x.team} size={22} />}
        {x.color && <span aria-hidden className="w-2 h-2 rotate-45 shrink-0" style={{ background: x.color }} />}
        <span className="min-w-0 flex-1 truncate">{x.label}</span>
        {x.live && <span aria-hidden className="nav-live-dot w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
      </PlaceLink>
      {x.children && x.children.length > 1 && <ul className="v10-deeper">{x.children.map((c) => <Item key={c.key} x={c} />)}</ul>}
    </li>
  );
}

function Flyout({ entry, top, onLeave }: { entry: NavEntry; top: number; onLeave: () => void }) {
  return (
    <div className="v10-flyout" style={{ top }} onPointerLeave={onLeave} role="menu" aria-label={entry.label}>
      <p className="v10-sub-head px-2 pb-1">{entry.label}</p>
      <ul className="grid">{entry.items.map((x) => <Item key={x.key} x={x} />)}</ul>
    </div>
  );
}

function RailSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const folded = model.fold.folded;
  const [open, setOpen] = useState<{ id: string; top: number } | null>(null);
  const timer = useRef(0);
  useEffect(() => { setOpen(null); }, [model.here]);
  const show = (entry: NavEntry, el: HTMLElement) => {
    window.clearTimeout(timer.current);
    if (!entry.items.length) { setOpen(null); return; }
    timer.current = window.setTimeout(() => setOpen({ id: entry.id, top: Math.max(8, el.getBoundingClientRect().top / (el.getBoundingClientRect().height / el.offsetHeight || 1) - 8) }), 120);
  };
  const hide = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(null), 220); };
  const shown = open ? model.places.find((p) => p.id === open.id) : null;
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list v10-rail flex flex-col items-stretch" data-folded={folded ? '' : undefined}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(null); }}>
      <div className="shrink-0 grid place-items-center h-16 px-2"><HomeLogo height={folded ? 18 : 22} className="max-w-full" /></div>
      <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10-rail-item mx-2"><Search className="w-[19px] h-[19px]" aria-hidden />{!folded && <span>{t('side.search')}</span>}</button>
      <ul className="flex-1 min-h-0 overflow-y-auto nav-noscroll grid content-start gap-1 px-2 pt-2" onPointerLeave={hide}>
        {model.places.map((p) => (
          <li key={p.id}>
            <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} title={`${p.label} (${p.key})`} className="v10-rail-item"
              onPointerEnter={(e) => show(p, e.currentTarget)} onFocus={(e) => show(p, e.currentTarget)}>
              <span className="relative"><p.Icon className="w-[20px] h-[20px]" />{p.dot && <Dot className="absolute -top-1 -right-1.5" />}</span>
              {!folded && <span className="text-center leading-tight">{p.label}</span>}
            </PlaceLink>
          </li>
        ))}
      </ul>
      {shown && !folded && <Flyout entry={shown} top={open!.top} onLeave={hide} />}
      <div className="v10-bottom shrink-0 grid justify-items-center gap-2 py-3 px-2">
        {!folded && <LiveElement live={model.live} align="beside" compact className="!px-2 max-w-full" />}
        <Account align="beside" />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Szyna', width: 104, folded: 64, Component: RailSide });
