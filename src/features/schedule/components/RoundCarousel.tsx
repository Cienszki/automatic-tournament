'use client';

// The schedule of a Swiss tournament: one slide per round with every match of it, the playoffs last.

import { Coffee } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { SwissRound } from '../domain/schedule';
import { firstUnfinished } from '../domain/select';
import { Arrow, Dots, EmptySet, NoMatches, Slide, SlideTitle } from './carousel-parts';
import { MatchCard } from './MatchCard';

export function RoundCarousel({ rounds }: { rounds: SwissRound[] }) {
  const t = useTranslations('schedulePage');
  // The round in progress: the first with anything left to play, whatever the time.
  const [index, setIndex] = useState(() => firstUnfinished(rounds.map((r) => r.cards)));
  const [direction, setDirection] = useState(0);
  const current = rounds[Math.min(index, rounds.length - 1)];
  if (!current) return <NoMatches text={t('noMatches')} />;

  const label = (round: SwissRound | undefined) => (!round ? null : round.number === null ? t('playoffs') : t('round', { number: round.number }));
  const go = (to: number) => {
    if (to === index || !rounds[to]) return;
    setDirection(to > index ? 1 : -1);
    setIndex(to);
  };
  const played = current.cards.filter((c) => c.status === 'completed').length;
  return (
    <div className="relative w-full py-2 md:py-3">
      <div className="relative mb-4 md:mb-6">
        <Arrow side="previous" kicker={t('previous')} label={label(rounds[index - 1])} onClick={() => go(index - 1)} />
        <Arrow side="next" kicker={t('next')} label={label(rounds[index + 1])} onClick={() => go(index + 1)} />
        <SlideTitle note={current.cards.length > 0 ? t('played', { played, total: current.cards.length }) : undefined}>{label(current)}</SlideTitle>
        <Dots labels={rounds.map((r) => label(r)!)} current={index} onSelect={go} />
      </div>
      <div className="relative overflow-hidden">
        {rounds.map((round, i) => (
          <Slide key={i} current={round === current} direction={direction}>
            {round.cards.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
                {round.cards.map((card) => <MatchCard key={card.id} card={card} />)}
              </div>
            ) : <EmptySet text={t('noMatchesInRound')} />}
            {round.byeTeams.length > 0 && (
              <p className="mt-4 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-widest text-[var(--tournament-secondary-text)]">
                <Coffee className="h-3.5 w-3.5 shrink-0" />{t('bye', { teams: round.byeTeams.join(', ') })}
              </p>
            )}
          </Slide>
        ))}
      </div>
    </div>
  );
}
