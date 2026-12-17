'use client';

// Side navigation 12, "Zakładki": folder tabs standing on the left edge. Each place is a tab with its
// word written upward; the current tab takes the page's surface and reaches into it, like the tab of
// a physical folder, while the others sit back on a darker strip. The logo is at the top, search and
// the live dot under it, the account at the bottom.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { AccountMini, defineSide, LiveDot, livePlace, PlaceIcon, PlaceLink, TeamCrest, TournamentLogo, useSeason, type NavigationModel } from '../kit';

function TabsSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const live = model.live;
  const lit = live && (live.kind === 'live' || live.kind === 'lives');
  const to = live ? livePlace(live) : null;
  return (
    <nav aria-label={t('phone.tabs')} className="v10-tabs h-full flex flex-col items-center py-3">
      <PlaceLink to={model.home.place} aria-label={t('words.start')} title={t('words.start')} className="shrink-0 w-10 h-10 grid place-items-center overflow-hidden rounded-lg mb-2"><TournamentLogo kind="organizer" height={38} /></PlaceLink>
      <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10-icon shrink-0 mb-1"><Search className="w-4 h-4" aria-hidden /></button>
      {lit && to && <PlaceLink to={to} title={t('live.now')} className="shrink-0 grid place-items-center w-8 h-8"><LiveDot /></PlaceLink>}
      {live?.kind === 'next' && to && (
        <PlaceLink to={to} title={t('live.next')} className="shrink-0 grid justify-items-center gap-1 py-1.5 w-11 rounded-lg" style={{ border: '1px solid var(--line)' }}>
          <TeamCrest team={season.team(live.match.a)} size={18} /><TeamCrest team={season.team(live.match.b)} size={18} />
        </PlaceLink>
      )}
      <ul className="flex-1 min-h-0 w-full overflow-y-auto nav-noscroll grid content-start gap-1.5 pt-3">
        {model.places.map((p) => (
          <li key={p.id} className="grid">
            <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} title={`${p.label} (${p.key})`} className="v10-tab">
              <PlaceIcon entry={p} size={16} />
              <span className="v10-tab-word">{p.label}</span>
            </PlaceLink>
          </li>
        ))}
      </ul>
      <div className="shrink-0 pt-3"><AccountMini /></div>
    </nav>
  );
}

export default defineSide({ name: 'Zakładki', width: 64, folded: 64, Component: TabsSide });
