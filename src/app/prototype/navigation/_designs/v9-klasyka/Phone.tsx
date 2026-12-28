'use client';

// The phone: a compact top bar (the logo, the way to Start; search; the account), the places under
// the thumb. What is live now stands in the top bar. The tab bar uses the rail's
// words; a word on two lines ("Gra karciana", "Moja drużyna") keeps its icon level with the others.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import { Account, Dot, HomeLogo, LiveList, SearchButton, type LiveState } from './Header';
import type { NavigationModel } from './navigation';
import { Panel, usePopover } from './Popover';

export function PhoneTop({ model }: { model: NavigationModel }) {
  return (
    <div className="v9-gutter flex items-center gap-2 h-full">
      <HomeLogo height={22} className="min-w-0" />
      <span className="ml-auto" />
      <LiveInBar live={model.live} />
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

/** What is live now, inside the top bar, so nothing covers the page (owner, 2026-12-28). Quiet when nothing is live. */
function LiveInBar({ live }: { live: LiveState }) {
  const pop = usePopover();
  const season = useSeason();
  const t = useTranslations('v9');
  if (!live || (live.kind !== 'live' && live.kind !== 'lives')) return null;
  const cls = 'inline-flex items-center gap-1.5 h-11 px-1 text-[12.5px] font-bold whitespace-nowrap';
  if (live.kind === 'live') {
    return (
      <PlaceLink to={live.match.place} aria-label={t('live.now')} className={cls}>
        <LiveDot /><TeamCrest team={season.team(live.match.a)} size={18} />
        <span className="font-logik-extended-bold tabular-nums">{live.match.scoreA}:{live.match.scoreB}</span>
        <TeamCrest team={season.team(live.match.b)} size={18} />
      </PlaceLink>
    );
  }
  return (
    <div ref={pop.box}>
      <button ref={pop.trigger} type="button" onClick={pop.toggle} aria-expanded={pop.open} className={cls} style={{ color: 'var(--live)' }}><LiveDot />{t('live.many', { n: live.matches.length })}</button>
      {pop.open && <Panel align="center" aria-label={t('live.list')} className="!fixed !left-3 !right-3 !translate-x-0 !top-[60px]"><LiveList matches={live.matches} onPick={() => pop.setOpen(false)} /></Panel>}
    </div>
  );
}
