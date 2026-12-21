'use client';

// The phone: a compact top bar (the logo, the way to Start; search; the account), the places under
// the thumb, and the live element floating as a pill just above them. The tab bar uses the rail's
// words; a word on two lines ("Gra karciana", "Moja drużyna") keeps its icon level with the others.

import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { PlaceLink } from '../../_shared/nav';
import { Account, Dot, HomeLogo, LiveContent, LiveList, livePlace, SearchButton, type LiveState } from './Header';
import type { NavigationModel } from './navigation';
import { Panel, usePopover } from './Popover';

export function PhoneTop({ model }: { model: NavigationModel }) {
  return (
    <div className="v9-gutter flex items-center gap-2 h-full">
      <HomeLogo height={22} className="min-w-0" />
      <span className="ml-auto" />
      <SearchButton onOpen={model.search.open} />
      <Account />
    </div>
  );
}

export function TabBar({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  return (
    <nav aria-label={t('phone.tabs')} className="v9-tabbar fixed inset-x-0 bottom-0 z-30 grid" style={{ gridTemplateColumns: `repeat(${model.places.length}, minmax(0, 1fr))` }}>
      {model.places.map((w) => (
        <PlaceLink key={w.id} to={w.place} aria-current={w.current ? 'page' : undefined} className="v9-tabbar-item relative flex flex-col items-center justify-start gap-1 h-[58px] pt-[9px] px-0.5 outline-none">
          <span className="relative"><w.Icon className="w-[21px] h-[21px]" />{w.dot && <Dot className="absolute -top-0.5 -right-1.5" />}</span>
          <span className="text-[10px] font-semibold leading-[1.05] text-center max-w-full [overflow-wrap:anywhere]">{t(`phone.words.${w.id}`)}</span>
        </PlaceLink>
      ))}
    </nav>
  );
}

/** The live element as a pill above the tab bar, one tap away on every screen but Start. */
export function LivePill({ live, hidden }: { live: LiveState; hidden: boolean }) {
  const pop = usePopover();
  const t = useTranslations('v9');
  if (!live || hidden) return null;
  const to = livePlace(live);
  const cls = 'v9-pill inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13px] whitespace-nowrap';
  return (
    <div ref={pop.box} className="v9-pill-wrap fixed left-1/2 -translate-x-1/2 z-30">
      {to ? <PlaceLink to={to} className={cls}><LiveContent live={live} /></PlaceLink>
        : <button ref={pop.trigger} type="button" onClick={pop.toggle} aria-expanded={pop.open} className={cls}><LiveContent live={live} /></button>}
      {pop.open && live.kind === 'lives' && (
        <Panel align="center" aria-label={t('live.list')} className={cn('!top-auto bottom-full mb-2 w-[calc(100vw-24px)] max-w-[420px]')}><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>
      )}
    </div>
  );
}
