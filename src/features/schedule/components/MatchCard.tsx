'use client';

// One match on the schedule. Opens the match's dialog.

import { Calendar, Clock, Trophy, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { TeamLogo } from '@/ui/TeamLogo';
import type { Card } from '../domain/schedule';
import { winnerSide } from '../domain/select';
import { useSchedule } from './schedule-context';
import styles from './schedule.module.css';

export function MatchCard({ card, accent = null }: { card: Card; accent?: string | null }) {
  const { open } = useSchedule();
  const live = card.status === 'live';
  return (
    <button
      type="button"
      data-match={card.id}
      onClick={(e) => {
        // Safari does not focus a clicked button, and the dialog gives the focus back to what had it.
        e.currentTarget.focus();
        open({ card, accent });
      }}
      style={accent ? ({ '--accent': accent } as CSSProperties) : undefined}
      className={`group relative block w-full overflow-hidden rounded-xl border p-3 text-left backdrop-blur-md ${styles.card} ${live
        ? 'border-red-500/30 bg-gradient-to-r from-red-500/10 via-red-500/5 to-transparent shadow-[0_0_30px_rgba(239,68,68,0.1)]'
        : 'border-white/15 bg-white/10 shadow-sm hover:border-white/25 hover:bg-white/[0.16] hover:shadow-md'}`}
    >
      {live && <span className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-r from-red-500/5 to-transparent" />}
      <When card={card} live={live} />
      <span className="flex items-center gap-3">
        <Side card={card} side="a" />
        <Score card={card} live={live} />
        <Side card={card} side="b" />
      </span>
    </button>
  );
}

function When({ card, live }: { card: Card; live: boolean }) {
  const t = useTranslations('schedulePage');
  return (
    // Dimmed until hover, except while the match is live.
    <span className={`mb-2 flex items-center justify-between gap-2 text-[var(--tournament-secondary-text)] transition-opacity duration-300 ${live ? '' : 'opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>
      <span className="flex min-w-0 items-center gap-2">
        {live ? (
          <span className="flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-400">
            <Zap className="h-3 w-3 animate-pulse text-red-500" />{t('live')}
          </span>
        ) : (
          <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-xs uppercase tracking-wider">
            <Calendar className="h-3 w-3" />{card.date ?? t('toBeDecided')}
          </span>
        )}
        {card.playoff !== undefined && (
          <span className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--tournament-primary)]">
            <Trophy className="h-3 w-3" />{card.playoff ? t('playoffsCode', { code: card.playoff }) : t('playoffs')}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs">
        <Clock className="h-3 w-3" />{card.time ?? '--:--'}
      </span>
    </span>
  );
}

function Side({ card, side }: { card: Card; side: 'a' | 'b' }) {
  const t = useTranslations('schedulePage');
  const { teams } = useSchedule();
  const id = card[side];
  const team = id ? teams[id] : undefined;
  const name = team?.name ?? t('noTeam');
  const won = winnerSide(card) === side;
  const done = card.status === 'completed';
  return (
    <span className={`flex min-w-0 flex-1 items-center gap-2 ${side === 'b' ? 'flex-row-reverse' : ''} ${won ? '' : done ? 'opacity-50' : 'opacity-90'}`}>
      <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
        <TeamLogo name={name} src={team?.logoUrl ?? null} fallbackClassName={`rounded-lg border border-white/10 text-sm font-bold text-[var(--tournament-primary-text)] ${styles.logo}`} />
      </span>
      <span className={`line-clamp-2 break-words font-logik-extended-bold text-xs leading-tight ${side === 'b' ? 'text-right' : ''} ${done && !won ? 'text-[var(--tournament-secondary-text)]' : 'text-[var(--tournament-primary-text)]'}`} title={name}>
        {name}
      </span>
    </span>
  );
}

function Score({ card, live }: { card: Card; live: boolean }) {
  const t = useTranslations('schedulePage');
  if (card.status === 'scheduled') {
    return (
      <span className="flex w-12 shrink-0 justify-center font-mono text-xs font-bold tracking-wider text-[var(--tournament-secondary-text)] opacity-40 transition-opacity duration-300 group-hover:opacity-100">
        {t('bestOfShort', { games: card.bestOf })}
      </span>
    );
  }
  const winner = winnerSide(card);
  const draw = !live && winner === null;
  const color = (side: 'a' | 'b') => (winner === side || draw ? 'text-[var(--tournament-primary)]' : 'text-[var(--tournament-secondary-text)]');
  return (
    <span className="flex w-12 shrink-0 items-center justify-center gap-2 font-logik-extended-bold text-2xl tabular-nums" data-score>
      <span className={color('a')}>{card.scoreA}</span>
      <span className="text-lg text-[var(--tournament-secondary-text)]">:</span>
      <span className={color('b')}>{card.scoreB}</span>
    </span>
  );
}
