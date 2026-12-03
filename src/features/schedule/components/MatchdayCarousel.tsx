'use client';

// The schedule of a league: a season round chosen in a list, one slide per matchday with the
// divisions side by side, the playoffs as the last round.

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { DivisionColumn, LeagueRound, Matchday } from '../domain/schedule';
import { cardsOfMatchday, firstFrom, firstUnfinished, openMatchday, startOfDay } from '../domain/select';
import { Arrow, Dots, EmptySet, NoMatches, Slide, SlideTitle, useBrowserLayoutEffect } from './carousel-parts';
import { MatchCard } from './MatchCard';
import { RoundSelect } from './RoundSelect';

const TIERS = [
  { text: 'text-shine-gold', bar: '#FFD700', glow: 'rgba(255, 215, 0, 0.3)' },
  { text: 'text-shine-silver', bar: '#C0C0C0', glow: 'rgba(192, 192, 192, 0.3)' },
  { text: 'text-shine-bronze', bar: '#CD7F32', glow: 'rgba(205, 127, 50, 0.3)' },
];
const tierStyle = (tier: number | null) => TIERS[tier === 1 ? 0 : tier === 2 ? 1 : 2];

const GRID: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
};
const MANY = 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

export function MatchdayCarousel({ rounds }: { rounds: LeagueRound[] }) {
  const t = useTranslations('schedulePage');
  const [at, setAt] = useState(() => openMatchday(rounds, firstUnfinished));
  const [direction, setDirection] = useState(0);
  // Once the clock is known: the first matchday with a match today or later.
  useBrowserLayoutEffect(() => setAt(openMatchday(rounds, (sets) => firstFrom(sets, startOfDay(Date.now())))), [rounds]);

  const round = rounds[at.round];
  const day = round?.matchdays[at.day];
  if (!round || !day) return <NoMatches text={t('noMatches')} />;

  const roundLabel = (r: LeagueRound) => (r.number === null ? t('playoffs') : t('round', { number: r.number }));
  const dayLabel = (d: Matchday | undefined) => (d ? t('matchday', { number: d.number }) : null);
  const go = (to: number) => {
    if (to === at.day || !round.matchdays[to]) return;
    setDirection(to > at.day ? 1 : -1);
    setAt({ ...at, day: to });
  };
  const chooseRound = (index: number) => {
    setDirection(0);
    setAt({ round: index, day: firstFrom(rounds[index].matchdays.map(cardsOfMatchday), startOfDay(Date.now())) });
  };
  return (
    <div className="relative w-full py-2 md:py-3">
      <div className="relative mb-4 md:mb-6">
        <Arrow side="previous" kicker={t('previous')} label={dayLabel(round.matchdays[at.day - 1])} onClick={() => go(at.day - 1)} />
        <Arrow side="next" kicker={t('next')} label={dayLabel(round.matchdays[at.day + 1])} onClick={() => go(at.day + 1)} />
        <RoundSelect labels={rounds.map(roundLabel)} current={at.round} onSelect={chooseRound} />
        <SlideTitle>{round.number === null ? t('playoffs') : dayLabel(day)}</SlideTitle>
        <Dots labels={round.matchdays.map((d) => dayLabel(d)!)} current={at.day} onSelect={go} />
      </div>
      <div className="relative overflow-hidden">
        {rounds.flatMap((r, ri) => r.matchdays.map((d, di) => (
          <Slide key={`${ri}-${di}`} current={ri === at.round && di === at.day} direction={direction}>
            <div className={`grid gap-4 md:gap-6 xl:gap-8 ${GRID[d.columns.length] ?? MANY}`}>
              {d.columns.map((column) => <Division key={column.id} column={column} title={r.number === null ? t('playoffs') : column.name} />)}
            </div>
          </Slide>
        )))}
      </div>
    </div>
  );
}

function Division({ column, title }: { column: DivisionColumn; title: string | null }) {
  const t = useTranslations('schedulePage');
  const style = tierStyle(column.tier);
  return (
    <section className="relative h-full overflow-hidden rounded-2xl border border-white/5 bg-white/[0.02] transition-colors duration-500 hover:bg-white/[0.04] md:rounded-3xl">
      {title && (
        <div className="flex min-w-0 items-center gap-3 border-b border-white/5 p-4 pb-3 md:gap-4 md:p-6 md:pb-4">
          <span className="h-7 w-1.5 shrink-0 rounded-full md:h-8" style={{ backgroundColor: style.bar, boxShadow: `0 0 15px ${style.glow}` }} />
          <h3 className={`min-w-0 truncate font-logik-extended-bold text-lg uppercase tracking-wider sm:text-xl md:text-2xl ${style.text}`} title={title}>{title}</h3>
        </div>
      )}
      <div className="space-y-2.5 px-3 pb-4 sm:space-y-3 sm:px-4 sm:pb-6">
        {column.cards.length > 0
          ? column.cards.map((card) => <MatchCard key={card.id} card={card} accent={column.color} />)
          : <EmptySet text={t('noMatchesInMatchday')} />}
      </div>
    </section>
  );
}
