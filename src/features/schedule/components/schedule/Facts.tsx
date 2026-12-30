// The quiet line under a match: what its row says nowhere else. Its day (a round's poster) or its
// hour (once the score stands where the hour would), its group or playoff round, its format, and
// what is unusual: a new time proposed, a stand-in, who casts it; for a live match the game that is
// on and where to watch it.

import { CalendarClock, Mic, UserRoundPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { StreamIcon } from '../icons';
import { liveGame } from '../../domain/live';
import { isReplayed, isWalkover, type SeasonMatch } from '../../domain/season';
import type { ScheduleView } from '../../domain/view';
import { dayWords, kindWords, stageWords, timeWords } from '../../domain/words';
import { CastLink, MineMark } from './visitor';

interface FactsProps {
  view: ScheduleView;
  m: SeasonMatch;
  /** Say its weekday and date, or its hour. */
  day?: boolean;
  time?: boolean;
  stage?: boolean;
  className?: string;
}

/** The parts of the line in plain text, in order. */
function usePlain({ view, m, day, time, stage = true }: FactsProps, kind: string | null): string {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season } = view;
  const live = m.status === 'live';
  // Where the captains set the times, a format is said only where it is not the stage's usual one.
  const pages = season.format === 'mmr-limited';
  const usual = pages && season.stages.find((s) => s.id === m.stageId)?.bestOf === m.bestOf;
  return [
    day && m.at !== null && !live ? dayWords(m.at, season) : null,
    time && m.at !== null && !live ? timeWords(m.at, season) : null,
    stage && !(pages && live && kind) ? stageWords({ t, r }, season, m) : null,
    m.status === 'upcoming' && !usual ? t('bestOf', { n: m.bestOf }) : null,
    isWalkover(m) ? t('walkover') : null,
  ].filter(Boolean).join(' · ');
}

/** "Na żywo · gra 2". */
export function LiveLabel({ m }: { m: SeasonMatch }) {
  const t = useTranslations('schedule');
  return <span className="facts-live"><span aria-hidden className="site-live-dot" />{t('liveGame', { n: liveGame(m) })}</span>;
}

function Marks({ view, m, crowded }: { view: ScheduleView; m: SeasonMatch; crowded: boolean }) {
  const t = useTranslations('schedule');
  const { season } = view;
  const live = m.status === 'live';
  const names = m.casters.map((c) => c.name ?? t('caster')).join(', ');
  const standins = season.format === 'mmr-limited' && m.status !== 'done' ? m.standins : [];
  const who = standins.map((s) => t('standinFor', { name: s.name, team: season.teams.get(s.teamId)?.name ?? '' })).join(', ');
  return (
    <>
      {m.proposedAt !== null && <span className="facts-strong" data-tip={t('moved')}><CalendarClock aria-hidden />{t('moved')}</span>}
      {standins.length > 0 && <span data-tip={who}><UserRoundPlus aria-hidden />{live || crowded ? <span className="sr-only">{who}</span> : t('standin')}</span>}
      {names && m.status !== 'done' && !crowded && <span className="facts-cast" data-tip={t('casters', { names })}><Mic aria-hidden /><span>{names}</span></span>}
      {m.status === 'upcoming' && m.a && m.b && !m.casters.length && <CastLink matchId={m.id} />}
    </>
  );
}

export function Facts(props: FactsProps) {
  const { view, m, className = '' } = props;
  const t = useTranslations('schedule');
  const { season } = view;
  const kind = kindWords(t, m);
  const plain = usePlain(props, kind);
  const live = m.status === 'live';
  const next = season.format === 'mmr-limited' && view.next.has(m.id);
  const mine = [m.a, m.b].filter((id): id is string => id !== null && view.nextOf.get(id)?.id === m.id);
  // One line holds two marks beside the plain facts: with more, the casters go and the stand-in keeps its icon.
  const crowded = season.format === 'mmr-limited' && [next, m.proposedAt !== null, !!kind, m.standins.length > 0].filter(Boolean).length > 1;
  const watch = m.casters.find((c) => c.isMain)?.streamUrl ?? view.streamUrl;
  return (
    <span className={`facts ${className}`}>
      {live && <LiveLabel m={m} />}
      {mine.length > 0 && <MineMark teams={mine} fallback={next ? <span className="facts-mark">{t('next')}</span> : null} />}
      {plain && <span className="tabular-nums">{plain}</span>}
      {kind && <span className={isReplayed(m) ? 'font-bold' : 'facts-strong'}>{kind}</span>}
      <Marks view={view} m={m} crowded={crowded} />
      {live && watch && <a href={watch} target="_blank" rel="noopener noreferrer" className="facts-act facts-strong"><StreamIcon href={watch} />{t('watch')}</a>}
    </span>
  );
}
