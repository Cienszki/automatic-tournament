'use client';

// Side navigation 1, "Lista": the logo (Start) on top, then search, the places as a list with icons,
// the current place's own items nested under it (rounds as chips, teams with crests, groups, stats
// categories with their pages), and the live element and the account at the bottom. Folded, the
// column keeps the icons, and every name is in its tooltip.

import { ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef } from 'react';
import { Account, cn, defineSide, Dot, HomeLogo, LiveDot, LiveElement, livePlace, PlaceLink, TeamCrest, useSeason, type NavEntry, type NavigationModel, type NavItem } from '../kit';

/** Rounds or days as small chips under their heading ("Rundy", "Playoffy", a month). */
function Chips({ items }: { items: NavItem[] }) {
  const groups: { name: string; items: NavItem[] }[] = [];
  for (const x of items) { const last = groups.at(-1); if (last && last.name === (x.group ?? '')) last.items.push(x); else groups.push({ name: x.group ?? '', items: [x] }); }
  return (
    <div className="grid gap-2.5 pt-1 pb-2">
      {groups.map((g) => (
        <div key={g.name + g.items[0].key}>
          <p className="v10-sub-head">{g.name}</p>
          <div className="grid grid-cols-4 gap-1">
            {g.items.map((x) => (
              <PlaceLink key={x.key} to={x.place} title={x.label} aria-current={x.current ? 'page' : undefined} className={cn('v10-chip relative', x.done && 'v10-chip-done')}>
                {x.sub && <span className="block text-[9.5px] leading-none uppercase opacity-75 mb-0.5">{x.sub}</span>}
                <span className="font-logik-extended-bold tabular-nums text-[12.5px] leading-none">{x.short ?? x.label}</span>
                {x.live && <span aria-hidden className="nav-live-dot absolute top-1 right-1 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
              </PlaceLink>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Rows({ items, depth = 0 }: { items: NavItem[]; depth?: number }) {
  return (
    <ul className={cn('grid', depth > 0 && 'v10-deeper')}>
      {items.map((x) => (
        <li key={x.key}>
          <PlaceLink to={x.place} title={x.sub || x.label} aria-current={x.current ? 'page' : undefined} className={cn('v10-sub', depth > 0 && 'v10-sub-page')}>
            {x.team !== undefined && <TeamCrest team={x.team} size={22} />}
            {x.color && <span aria-hidden className="w-2 h-2 rotate-45 shrink-0" style={{ background: x.color }} />}
            <span className="min-w-0 flex-1 truncate">{x.label}</span>
            {x.mine && <Dot />}
          </PlaceLink>
          {x.children && x.current && x.children.length > 1 && <Rows items={x.children} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}

function Nested({ entry }: { entry: NavEntry }) {
  if (!entry.items.length) return null;
  return <div className="v10-nested">{entry.id === 'schedule' ? <Chips items={entry.items} /> : <Rows items={entry.items} />}</div>;
}

function Place({ entry, folded }: { entry: NavEntry; folded: boolean }) {
  return (
    <li>
      <PlaceLink to={entry.place} aria-current={entry.current ? 'page' : undefined} title={folded ? `${entry.label} (${entry.key})` : undefined} className="v10-place group">
        <span className="relative shrink-0"><entry.Icon className="w-[19px] h-[19px]" />{entry.dot && <Dot className="absolute -top-1 -right-1.5" />}</span>
        {!folded && <span className="min-w-0 flex-1 truncate">{entry.label}</span>}
        {!folded && <kbd className="v10-key">{entry.key}</kbd>}
      </PlaceLink>
      {entry.current && !folded && <Nested entry={entry} />}
    </li>
  );
}

/** Folded, the live element is a small door: a dot and both crests. */
function LiveSmall({ model }: { model: NavigationModel }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const live = model.live;
  if (!live) return null;
  const to = livePlace(live);
  const crests = live.kind === 'registration' ? [] : live.kind === 'lives' ? live.matches.slice(0, 2).map((m) => m.a) : [live.match.a, live.match.b];
  const body = (
    <>
      {(live.kind === 'live' || live.kind === 'lives') && <LiveDot />}
      {crests.map((id, i) => <TeamCrest key={i} team={season.team(id)} size={20} />)}
    </>
  );
  const title = live.kind === 'registration' ? t('live.registration') : live.kind === 'next' ? t('live.next') : t('live.now');
  return to ? <PlaceLink to={to} className="v10-live-small" title={title}>{body}</PlaceLink> : <span className="v10-live-small" title={title}>{body}</span>;
}

function ListSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const folded = model.fold.folded;
  const scroller = useRef<HTMLDivElement>(null);
  // The current item stays in view when the list is long (every team, every day).
  useLayoutEffect(() => {
    const box = scroller.current;
    const el = box?.querySelector<HTMLElement>('.v10-nested [aria-current="page"]');
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 60) box.scrollTo({ top: top - box.clientHeight / 3 });
  }, [model.here]);
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list flex flex-col" data-folded={folded ? '' : undefined}>
      <div className={cn('shrink-0 flex items-center gap-2 h-16', folded ? 'justify-center px-2' : 'pl-5 pr-2')}>
        {folded
          ? <button type="button" onClick={model.fold.toggle} aria-label={t('side.unfold')} title={t('side.unfold')} className="v10-icon"><ChevronsRight className="w-4 h-4" aria-hidden /></button>
          : <>
              <HomeLogo height={24} className="min-w-0 flex-1" />
              <button type="button" onClick={model.fold.toggle} aria-label={t('side.fold')} title={t('side.fold')} className="v10-icon shrink-0"><ChevronsLeft className="w-4 h-4" aria-hidden /></button>
            </>}
      </div>
      <div className={cn('shrink-0 pb-3', folded ? 'px-3' : 'px-4')}>
        <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={folded ? `${t('side.search')} (/)` : undefined} className="v10-search">
          <Search className="w-4 h-4 shrink-0" aria-hidden />
          {!folded && <><span className="flex-1 text-left">{t('side.search')}</span><kbd className="v10-key">/</kbd></>}
        </button>
      </div>
      <div ref={scroller} className={cn('flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-noscroll pb-4', folded ? 'px-3' : 'px-3')}>
        <ul className="grid gap-0.5">{model.places.map((p) => <Place key={p.id} entry={p} folded={folded} />)}</ul>
      </div>
      <div className={cn('v10-bottom shrink-0 grid gap-2 py-3', folded ? 'px-3 justify-items-center' : 'px-4')}>
        {folded ? <LiveSmall model={model} /> : <LiveElement live={model.live} align="beside" className="w-full justify-center" />}
        <Account align="beside" wide={!folded} />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Lista', width: 272, folded: 72, Component: ListSide });
