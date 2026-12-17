'use client';

// Side navigation 9, "Teraz": a scoreboard column, like a livescore site. The top is a "now" panel:
// the live matches with their scores, else today's matches, else the next ones, as compact cards
// with crests and times that open the match. Below it, the places as a plain list.

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { Account, defineSide, HomeLogo, MatchCard, PlaceIcon, PlaceLink, useSeason, type NavigationModel, type SeasonMatch } from '../kit';

function useBoard(): { title: string; matches: SeasonMatch[] } {
  const season = useSeason();
  if (season.live.length) return { title: 'Na żywo', matches: season.live.slice(0, 6) };
  const today = season.today.filter((m) => m.status !== 'bye');
  if (today.length) return { title: 'Dziś', matches: today.slice(0, 6) };
  const next = season.upcoming.filter((m) => m.a && m.b).slice(0, 4);
  if (next.length) return { title: 'Następne mecze', matches: next };
  return { title: 'Ostatnie wyniki', matches: season.lastResults(4) };
}

function NowSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const board = useBoard();
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list flex flex-col">
      <div className="shrink-0 flex items-center gap-2 h-14 pl-4 pr-3">
        <HomeLogo height={20} className="min-w-0 flex-1" />
        <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10-icon"><Search className="w-4 h-4" aria-hidden /></button>
      </div>
      <section className="v10-board shrink-0 mx-3 mb-3 max-h-[58%] flex flex-col" aria-label={board.title}>
        <div className="flex items-center justify-between px-3 h-9 shrink-0">
          <h2 className="text-[11px] uppercase tracking-[0.16em] font-bold" style={{ color: board.title === 'Na żywo' ? 'var(--live)' : 'var(--ink-heading)' }}>{board.title}</h2>
          <PlaceLink to={{ kind: 'schedule' }} className="text-[11.5px] hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>Terminarz →</PlaceLink>
        </div>
        <div className="min-h-0 overflow-y-auto nav-noscroll grid gap-1 px-1.5 pb-1.5">
          {board.matches.length ? board.matches.map((m) => <MatchCard key={m.id} m={m} />) : <p className="px-2 pb-2 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>Nic się teraz nie dzieje.</p>}
        </div>
      </section>
      <ul className="flex-1 min-h-0 overflow-y-auto nav-noscroll px-3 grid content-start gap-0.5">
        {model.places.map((p) => (
          <li key={p.id}>
            <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-sub !text-[14px] !min-h-[36px]"><PlaceIcon entry={p} size={16} /><span className="flex-1 truncate">{p.label}</span></PlaceLink>
          </li>
        ))}
      </ul>
      <div className="v10-bottom shrink-0 py-3 px-3"><Account align="beside" wide /></div>
    </nav>
  );
}

export default defineSide({ name: 'Teraz', width: 300, folded: 300, Component: NowSide });
