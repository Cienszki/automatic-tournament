'use client';

// The head of the match dialog: the status (or the date, as a calendar link), who casts it, and the
// two teams with the score.

import { Calendar, Radio, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { streamLabel } from '@/lib/stream-link';
import { formatDate } from '@/platform/format';
import { TeamLogo } from '@/ui/TeamLogo';
import { googleCalendarUrl } from '../domain/calendar-link';
import type { CasterLine } from '../domain/match-detail';
import type { Card } from '../domain/schedule';
import { winnerSide } from '../domain/select';
import { useSchedule } from './schedule-context';

/** The two teams' names by team id, or the word for a side not decided yet. */
export function useTeamNames(card: Card) {
  const t = useTranslations('matchDialog');
  const { teams } = useSchedule();
  const name = (id: string | null) => (id ? teams[id]?.name : undefined) ?? t('noTeam');
  return { a: name(card.a), b: name(card.b), of: name };
}

export function MatchStatus({ card }: { card: Card }) {
  const t = useTranslations('matchDialog');
  if (card.status === 'scheduled') return <MatchDate card={card} />;
  const live = card.status === 'live';
  return (
    <div className="mb-8 flex justify-center">
      <div className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold uppercase tracking-wider ${live
        ? 'border-red-500/30 bg-red-500/20 text-red-400'
        : 'border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]'}`}
      >
        {live ? <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> : <Trophy className="h-4 w-4" />}
        {t(live ? 'live' : 'completed')}
      </div>
    </div>
  );
}

function MatchDate({ card }: { card: Card }) {
  const t = useTranslations('matchDialog');
  const { tournament } = useSchedule();
  const names = useTeamNames(card);
  const pill = 'flex items-center gap-2 rounded-full border border-[var(--tournament-primary-text)] bg-white/[0.04] px-5 py-2.5 text-xs uppercase tracking-widest';
  if (card.at === null) {
    return <div className="mb-8 flex justify-center"><span className={pill}><Calendar className="h-4 w-4" />{t('toBeDecided')}</span></div>;
  }
  const title = t('calendarTitle', { tournament: tournament.name, teamA: names.a, teamB: names.b });
  return (
    <div className="mb-8 flex flex-col items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-widest opacity-50">{t('addToCalendar')}</span>
      <a href={googleCalendarUrl(title, card.at)} target="_blank" rel="noopener noreferrer" className={`${pill} transition-all duration-300 hover:bg-white/[0.08]`}>
        <Calendar className="h-4 w-4" />
        {formatDate(card.at, 'full', tournament)}
      </a>
    </div>
  );
}

/** The main caster's stream is the match's stream; co-casters stand beside. */
export function MatchCasters({ casters: [main, ...others] }: { casters: CasterLine[] }) {
  const t = useTranslations('matchDialog');
  return (
    <div className="-mt-4 mb-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[var(--tournament-section-header)]">
      <span className="text-[10px] uppercase tracking-widest text-[var(--tournament-primary-text)] opacity-50">{t('casting')}</span>
      <CasterName caster={main} />
      {others.length > 0 && (
        <span className="flex flex-wrap items-center gap-2">
          <span className="opacity-50">{t('coCaster')}</span>
          {others.map((caster, i) => <CasterName key={i} caster={caster} />)}
        </span>
      )}
      {main.streamUrl && (
        <a href={main.streamUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[var(--tournament-primary)] underline-offset-4 hover:underline">
          <Radio className="h-4 w-4" />{streamLabel(main.streamUrl)}
        </a>
      )}
    </div>
  );
}

function CasterName({ caster }: { caster: CasterLine }) {
  return (
    <span className="flex items-center gap-2 font-bold">
      {caster.avatarUrl && (
        // Account pictures come from any host (Google, Discord, Steam): a plain image without a referrer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={caster.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover" />
      )}
      {caster.name}
    </span>
  );
}

export function MatchTeams({ card }: { card: Card }) {
  const t = useTranslations('matchDialog');
  const winner = winnerSide(card);
  const played = card.status !== 'scheduled';
  const color = (side: 'a' | 'b') => (winner === side ? 'text-[var(--accent)]' : 'text-white/50');
  return (
    <div className="flex items-center justify-between gap-3 sm:gap-8">
      <Team card={card} side="a" winner={winner} />
      <div className="flex shrink-0 flex-col items-center gap-3">
        <div className="flex items-center gap-2 font-logik-extended-bold text-3xl sm:gap-4 sm:text-5xl">
          <span className={color('a')}>{played ? card.scoreA : '-'}</span>
          <span className="text-white/20">:</span>
          <span className={color('b')}>{played ? card.scoreB : '-'}</span>
        </div>
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--tournament-heading)] sm:text-sm">{t('bestOf', { games: card.bestOf })}</div>
      </div>
      <Team card={card} side="b" winner={winner} />
    </div>
  );
}

function Team({ card, side, winner }: { card: Card; side: 'a' | 'b'; winner: 'a' | 'b' | null }) {
  const { teams } = useSchedule();
  const names = useTeamNames(card);
  const id = card[side];
  const won = winner === side;
  return (
    <div className={`flex min-w-0 flex-1 flex-col items-center gap-4 ${winner && !won ? 'opacity-40' : ''}`}>
      <div className="relative h-16 w-16 sm:h-24 sm:w-24">
        <TeamLogo
          name={names[side]}
          src={(id && teams[id]?.logoUrl) || null}
          className="object-contain drop-shadow-2xl"
          fallbackClassName="rounded-2xl border border-white/10 bg-white/5 text-3xl font-bold text-white/30"
        />
        {won && (
          <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] shadow-lg">
            <Trophy className="h-4 w-4 text-black" />
          </span>
        )}
      </div>
      <h3 className={`text-center font-logik-extended-bold text-sm uppercase tracking-wide [overflow-wrap:anywhere] sm:text-xl ${won ? 'text-[var(--accent)]' : 'text-[var(--tournament-section-header)]'}`}>
        {names[side]}
      </h3>
    </div>
  );
}
