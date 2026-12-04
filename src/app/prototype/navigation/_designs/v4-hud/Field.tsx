'use client';

// The field above the HUD: Start is the battlefield (the tournament's video with its words and
// doors), a team opens on the part its ability chose, everything else is the shared screen.

import { useTournament } from '@/context/TournamentContext';
import React from 'react';
import { useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { Pane } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { Countdown } from '../../_shared/pieces/matches';
import { RosterList, TeamBand, TeamColor, TeamMatches, TeamStyle } from '../../_shared/pieces/team';
import { words } from '../../_shared/season/time';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { t as shared } from '../../_shared/text';

function Battlefield() {
  const { tournament } = useTournament();
  const season = useSeason();
  const closes = words(season.registration.closes, season.zone);
  return (
    <Pane className="relative overflow-y-auto nav-scroll">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name}</h1>
      <div className="relative h-[38vh] lg:absolute lg:inset-0 lg:h-auto lg:min-h-[420px] grid px-4 py-6 lg:px-16"><HeroMedia className="!h-full !max-h-none !aspect-auto" /></div>
      <div aria-hidden className="hidden lg:block absolute inset-x-0 bottom-0 h-1/2 pointer-events-none" style={{ background: 'linear-gradient(0deg, color-mix(in srgb, var(--surface) 92%, transparent), transparent)' }} />
      <div className="relative lg:min-h-full flex flex-col justify-end site-gutter pb-56 lg:pb-5 lg:pt-[46vh]">
        <div className="flex flex-col lg:flex-row lg:items-end gap-5 lg:gap-10">
          <div className="min-w-0 max-w-3xl">
            <h2 className="font-logik-extended-bold text-[clamp(22px,2.6vw,46px)] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{tournament?.heroTitle || tournament?.name}</h2>
            {tournament?.description && <p className="mt-2 text-[15px] lg:text-[17px] leading-relaxed" style={{ color: 'var(--ink)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
            {season.registrationOpen && <p className="mt-1 tabular-nums text-[15px]" style={{ color: 'var(--ink)' }}>{shared('start.closes', { date: closes.dateLong, time: closes.time })} (<Countdown to={season.registration.closes} />)</p>}
          </div>
          <div className="lg:ml-auto flex flex-col gap-3 lg:items-end shrink-0">
            <HeroButtons />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><SocialLinks size={22} /><Sponsors height={30} /></div>
          </div>
        </div>
      </div>
    </Pane>
  );
}

function TeamPart({ id, tab }: { id: string; tab: string }) {
  const season = useSeason();
  const team = season.team(id);
  if (!team) return <PlaceScreen place={{ kind: 'team', id }} />;
  return (
    <Pane className="overflow-y-auto nav-scroll">
      <TeamColor team={team}>
        <TeamBand team={team} compact />
        <div className="site-gutter py-5 max-w-5xl mx-auto" style={{ color: 'var(--ink)' }}>
          {tab === 'matches' ? <TeamMatches team={team} /> : tab === 'roster' ? <RosterList team={team} /> : <TeamStyle team={team} />}
        </div>
      </TeamColor>
    </Pane>
  );
}

export function FieldScreen({ place }: { place: Place }) {
  const nav = useNav();
  const tab = nav.query('tab');
  if (place.kind === 'start') return <Battlefield />;
  if (place.kind === 'team' && tab && ['matches', 'roster', 'style'].includes(tab)) return <TeamPart id={place.id} tab={tab} />;
  return <PlaceScreen place={place} />;
}
