'use client';

// The phone: a compact top bar (mark, search, avatar), the five places under the thumb, and the live
// element floating as a pill just above them.

import { BarChart3, CalendarDays, Home, ListOrdered, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { Account, LiveContent, LiveList, livePlace, Mark, SearchButton, useLive } from './Header';
import { WORDS, wordOf, wordPlace, type Word } from './model';
import { Panel, usePopover } from './Popover';

const ICON: Record<Word, React.ComponentType<{ className?: string }>> = { start: Home, schedule: CalendarDays, tables: ListOrdered, teams: Shield, stats: BarChart3 };

export function PhoneTop({ onSearch }: { onSearch: () => void }) {
  return (
    <div className="v9-gutter flex items-center gap-2 h-full">
      <Mark height={22} className="min-w-0" />
      <span className="ml-auto" />
      <SearchButton onOpen={onSearch} />
      <Account />
    </div>
  );
}

export function TabBar({ here }: { here: Place }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const current = wordOf(here);
  return (
    <nav aria-label={t('phone.tabs')} className="v9-tabbar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5">
      {WORDS.map((w) => {
        const Icon = ICON[w];
        const on = w === current;
        return (
          <PlaceLink key={w} to={wordPlace(season, w)} aria-current={on ? 'page' : undefined} className="v9-tabbar-item relative flex flex-col items-center justify-center gap-1 h-[58px] outline-none">
            <Icon className="w-[21px] h-[21px]" />
            <span className="text-[10.5px] font-semibold leading-none">{t(`words.${w}`)}</span>
          </PlaceLink>
        );
      })}
    </nav>
  );
}

/** The live element as a pill above the tab bar, one tap away on every screen. */
export function LivePill({ hidden }: { hidden: boolean }) {
  const live = useLive();
  const pop = usePopover();
  const t = useTranslations('v9');
  if (!live || hidden) return null;
  const to = livePlace(live);
  const cls = 'v9-pill inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13px] whitespace-nowrap';
  return (
    <div ref={pop.box} className="v9-pill-wrap fixed left-1/2 -translate-x-1/2 z-30">
      {to ? <PlaceLink to={to} className={cls}><LiveContent live={live} compact /></PlaceLink>
        : <button ref={pop.trigger} type="button" onClick={pop.toggle} aria-expanded={pop.open} className={cls}><LiveContent live={live} compact /></button>}
      {pop.open && live.kind === 'lives' && (
        <Panel align="center" aria-label={t('live.list')} className={cn('!top-auto bottom-full mb-2 w-[calc(100vw-24px)] max-w-[420px]')}><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>
      )}
    </div>
  );
}
