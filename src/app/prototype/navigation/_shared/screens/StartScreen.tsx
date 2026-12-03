'use client';

// Start: the hero (video, images or logo), the description, the buttons, the links, the sponsors.

import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import { HeroMedia } from '../pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors } from '../pieces/links';
import { Countdown } from '../pieces/matches';
import { words } from '../season/time';
import { t } from '../text';
import { Pane } from '../pieces/basics';
import type { ScreenProps } from './Screen';

/** Only the words and buttons under the hero. */
export function StartCopy() {
  const { tournament } = useTournament();
  const season = useSeason();
  const closes = words(season.registration.closes, season.zone);
  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 lg:gap-10">
      <div className="min-w-0 max-w-4xl">
        <h2 className="text-xl sm:text-3xl lg:text-4xl uppercase tracking-[0.08em] font-logik-extended-bold mb-2 [overflow-wrap:anywhere]" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
        {(tournament?.description || season.registrationOpen) && (
          <p className="text-sm sm:text-base lg:text-lg leading-relaxed font-medium border-l-2 pl-4" style={{ borderColor: 'var(--accent)', color: 'var(--ink-muted)' }}>
            {tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}
            {season.registrationOpen && <span className="block mt-1 tabular-nums" style={{ color: 'var(--ink)' }}>{t('start.closes', { date: closes.dateLong, time: closes.time })} (<Countdown to={season.registration.closes} />)</span>}
          </p>
        )}
      </div>
      <HeroButtons className="lg:justify-end shrink-0" />
    </div>
  );
}

export function StartScreen(_: ScreenProps) {
  return (
    <Pane className="flex flex-col">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{t('places.start')}</h1>
      <div className="flex-1 min-h-0 flex flex-col nav-in overflow-y-auto nav-scroll">
        <div className="max-lg:flex-[1_0_auto] max-lg:grid max-lg:items-center lg:flex-[7_1_0] lg:min-h-[260px] py-4 lg:py-6 px-4 sm:px-8 lg:px-12"><HeroMedia /></div>
        <div className="shrink-0 site-gutter pb-5 pt-2"><StartCopy /></div>
        <div className="shrink-0 site-gutter pb-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <SocialLinks />
          <Sponsors />
          <PlaceLink to={{ kind: 'rules' }} className="text-sm hover:underline underline-offset-4 py-2" style={{ color: 'var(--ink-muted)' }}>{t('places.rules')}</PlaceLink>
        </div>
      </div>
    </Pane>
  );
}
