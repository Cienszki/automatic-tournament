'use client';

// A match's details over the schedule: its card's facts at once, the rest when it is read. A native
// dialog element: it traps the focus, closes on Escape and covers the page without a library.

import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, type CSSProperties } from 'react';
import { MatchCasters, MatchStatus, MatchTeams } from './MatchSummary';
import { MatchGames } from './MatchGames';
import { MatchPenalties, MatchRosters, MatchStandins } from './MatchPeople';
import { useSchedule, type OpenMatch } from './schedule-context';
import styles from './schedule.module.css';
import { useMatchDetail } from './use-match-detail';

export default function MatchDialog({ match, onClose }: { match: OpenMatch; onClose: (closed: OpenMatch) => void }) {
  const t = useTranslations('matchDialog');
  const dialog = useRef<HTMLDialogElement>(null);
  // Each opening shows the dialog, the same match opened again before its close event came included.
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, [match]);
  useEffect(() => {
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      // Every way out closes the element itself, and its close event ends the dialog here: closing is
      // what gives the focus back to the match's card.
      // A close event that comes after the dialog was shown again (the same match opened in the moment
      // between closing and the event) ends nothing.
      onClose={(e) => { if (!e.currentTarget.open) onClose(match); }}
      // A click on the backdrop lands on the dialog element itself, not on its content.
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-label={t('title')}
      style={{ '--accent': match.accent ?? 'var(--tournament-primary)' } as CSSProperties}
      className={`!m-auto w-[calc(100%-2rem)] max-w-[1100px] overflow-hidden rounded-lg border border-white/10 bg-black/25 p-0 text-[var(--tournament-primary-text)] shadow-2xl backdrop-blur-xl ${styles.dialog}`}
    >
      <div className="relative max-h-[85vh] overflow-y-auto p-5 sm:p-8 md:p-10">
        <div className="pointer-events-none absolute left-0 right-0 top-0 h-32 bg-gradient-to-b from-white/5 to-transparent" />
        <button type="button" onClick={() => dialog.current?.close()} aria-label={t('close')} className="absolute right-4 top-4 z-10 rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
        <div className="relative"><Content match={match} /></div>
      </div>
    </dialog>
  );
}

function Content({ match: { card } }: { match: OpenMatch }) {
  const t = useTranslations('matchDialog');
  const { tournament } = useSchedule();
  const read = useMatchDetail(tournament.id, card.id);
  const detail = read.status === 'ready' ? read.detail : null;
  return (
    <>
      <MatchStatus card={card} />
      {detail && detail.casters.length > 0 && <MatchCasters casters={detail.casters} />}
      <MatchTeams card={card} />
      <div className="my-8 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      {read.status === 'loading' && (
        <div className="flex items-center justify-center gap-3 py-10 text-white/30" role="status">
          <Loader2 className="h-5 w-5 animate-spin" /><span className="font-mono text-sm">{t('loading')}</span>
        </div>
      )}
      {read.status === 'failed' && (
        <div className="flex flex-col items-center gap-3 py-10 text-sm text-white/50" role="alert">
          {t('failed')}
          <button type="button" onClick={read.retry} className="rounded-full border border-white/10 px-5 py-2 hover:bg-white/5">{t('retry')}</button>
        </div>
      )}
      {detail && (
        <>
          {detail.penalties.length > 0 && <MatchPenalties card={card} penalties={detail.penalties} />}
          {card.status === 'completed' && <MatchGames card={card} games={detail.games} />}
          {card.status === 'completed' && detail.standins.length > 0 && <MatchStandins standins={detail.standins} />}
          {detail.rosters && <MatchRosters card={card} rosters={detail.rosters} />}
        </>
      )}
    </>
  );
}
