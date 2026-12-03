// The schedule page, rendered on the server with every match in the first response. Its client
// parts get only the texts of the schedule and of the match dialog.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { PageAtmosphere } from '@/ui/PageAtmosphere';
import type { Schedule } from '../domain/schedule';
import { CalendarCarousel } from './CalendarCarousel';
import { MatchdayCarousel } from './MatchdayCarousel';
import { RoundCarousel } from './RoundCarousel';
import { ScheduleProvider, type ScheduleTournament } from './schedule-context';

export async function ScheduleView({ tournament, schedule }: { tournament: ScheduleTournament; schedule: Schedule }) {
  const t = await getTranslations('schedulePage');
  const { schedulePage, matchDialog } = await getMessages();
  return (
    <div className="relative min-h-screen overflow-x-hidden text-white">
      <PageAtmosphere secondary="#dc2626" />
      <div className="relative z-10 mx-auto max-w-[1800px] space-y-4 px-2 py-4 sm:px-3 sm:py-6 md:space-y-6 lg:px-4">
        <h1 className="sr-only">{t('title')}</h1>
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--tournament-secondary-text)] md:text-sm">{tournament.name}</p>
          <div className="mx-auto mt-2 h-px w-20 rounded-full bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--tournament-primary)_50%,transparent)] to-transparent" />
        </div>
        {schedule.matches === 0 ? (
          <p className="py-20 text-center font-logik text-lg text-[var(--tournament-heading)]">{t('empty')}</p>
        ) : (
          <NextIntlClientProvider messages={{ schedulePage, matchDialog }}>
            <ScheduleProvider tournament={tournament} teams={schedule.teams}><Layout layout={schedule.layout} /></ScheduleProvider>
          </NextIntlClientProvider>
        )}
      </div>
    </div>
  );
}

function Layout({ layout }: { layout: Schedule['layout'] }) {
  switch (layout.format) {
    case 'league': return <MatchdayCarousel rounds={layout.rounds} />;
    case 'swiss': return <RoundCarousel rounds={layout.rounds} />;
    case 'mmr-limited': return <CalendarCarousel columns={layout.columns} />;
  }
}
