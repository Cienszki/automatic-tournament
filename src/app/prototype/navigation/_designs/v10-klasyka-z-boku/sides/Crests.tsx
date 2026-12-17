'use client';

// Side navigation 7, "Herby": team first, for fans. The places are a compact row of icons at the top;
// most of the column is a grid of every team's crest with its short name, each opening the team. The
// visitor's own team is pinned first, large, with its next match.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { Account, cn, defineSide, HomeLogo, LiveElement, PlaceIcon, PlaceLink, TeamCrest, useMyTeam, useNav, useSeason, words, type NavigationModel } from '../kit';

function CrestsSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const mine = useMyTeam();
  const nav = useNav();
  const here = nav.place.kind === 'team' || nav.place.kind === 'player' ? (nav.place.kind === 'team' ? nav.place.id : nav.place.team) : null;
  const shownHere = here ? season.team(here)?.id : null;
  const teams = season.teams.filter((x) => x.id !== mine?.id);
  const next = mine ? season.nextOf(mine.id) : null;
  const when = next?.at != null ? words(next.at, season.zone) : null;
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list flex flex-col">
      <div className="shrink-0 flex items-center gap-2 h-14 pl-4 pr-3">
        <HomeLogo height={20} className="min-w-0 flex-1" />
      </div>
      <ul className="shrink-0 flex items-center justify-between gap-0.5 px-2 pb-2" style={{ borderBottom: '1px solid var(--line)' }}>
        {model.places.map((p) => (
          <li key={p.id}>
            <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} title={`${p.label} (${p.key})`} aria-label={p.label} className="v10-crest-place"><PlaceIcon entry={p} size={18} /></PlaceLink>
          </li>
        ))}
        <li><button type="button" onClick={model.search.open} title={`${t('side.search')} (/)`} aria-label={t('side.search')} className="v10-crest-place"><Search className="w-[18px] h-[18px]" aria-hidden /></button></li>
      </ul>
      <div className="flex-1 min-h-0 overflow-y-auto nav-scroll px-3 py-3">
        {mine && (
          <PlaceLink to={mine.place} aria-current={shownHere === mine.id ? 'page' : undefined} className="v10-crest-mine mb-3">
            <TeamCrest team={mine} size={52} />
            <span className="min-w-0 flex-1">
              <span className="block text-[10.5px] uppercase tracking-[0.14em]" style={{ color: 'var(--mark)' }}>Twoja drużyna</span>
              <span className="block font-logik-extended-bold text-[15px] truncate" style={{ color: 'var(--ink-heading)' }}>{mine.name}</span>
              {next && when && <span className="block text-[12px] truncate" style={{ color: 'var(--ink-muted)' }}>vs {season.opponent(next, mine.id)?.name ?? 'TBD'} · {when.weekday} {when.time}</span>}
            </span>
          </PlaceLink>
        )}
        <p className="v10-sub-head px-1">Drużyny · {season.teams.length}</p>
        <ul className="grid grid-cols-3 gap-1.5">
          {teams.map((x) => (
            <li key={x.id}>
              <PlaceLink to={x.place} title={x.name} aria-current={shownHere === x.id ? 'page' : undefined} className={cn('v10-crest')}>
                <TeamCrest team={x} size={44} />
                <span className="block w-full truncate text-center text-[11px] font-semibold leading-tight">{x.tag || x.name}</span>
              </PlaceLink>
            </li>
          ))}
        </ul>
      </div>
      <div className="v10-bottom shrink-0 grid gap-2 py-3 px-3">
        <LiveElement live={model.live} align="beside" className="w-full justify-center" />
        <Account align="beside" wide />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Herby', width: 312, folded: 312, Component: CrestsSide });
