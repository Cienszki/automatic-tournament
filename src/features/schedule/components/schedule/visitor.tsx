'use client';

// What Terminarz says to one visitor only, over the page everybody gets: a player's next match, a
// caster's "Castuj", and which day is today. Asked for or known in the browser after the page is
// shown; the server's page holds the same place without it, so nothing jumps.

import { Mic } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useFrame } from '@/features/site/frame';
import { dayKey } from '@/platform/format';
import { TeamLogo } from '@/ui/TeamLogo';
import { MatchLink } from './MatchLink';

/** "Twój następny mecz" on the match's own row, for the players of the teams whose next match it is. */
export function MineMark({ teams, fallback }: { teams: readonly string[]; fallback?: React.ReactNode }) {
  const { visitor } = useFrame();
  const t = useTranslations('schedule');
  const team = visitor.places.team?.id;
  return team && teams.includes(team) ? <span className="facts-mark">{t('mine')}</span> : <>{fallback}</>;
}

/** Beside a match nobody casts yet, for a caster: to the caster's corner with this match chosen. */
export function CastLink({ matchId, className = 'facts-act facts-mark' }: { matchId: string; className?: string }) {
  const { visitor, href } = useFrame();
  const t = useTranslations('schedule');
  if (!visitor.places.caster) return null;
  return <a href={`${href({ kind: 'caster' })}?${new URLSearchParams({ match: matchId })}`} className={className}><Mic aria-hidden />{t('cast')}</a>;
}

export interface NextLine { href: string; opponent: string; logoUrl: string | null; when: string }

/** The visitor's next match when it stands on another step than the one shown. */
export function MyNextLine({ byTeam }: { byTeam: Readonly<Record<string, NextLine>> }) {
  const { visitor } = useFrame();
  const t = useTranslations('schedule');
  const line = byTeam[visitor.places.team?.id ?? ''];
  if (!line) return null;
  return (
    <div className="sch-mine">
      <MatchLink href={line.href}>
        <span className="facts-mark">{t('mine')}</span>
        <span className="sch-mine-team"><span className="sch-mine-logo"><TeamLogo name={line.opponent} src={line.logoUrl} /></span>{line.opponent}</span>
        <span className="sch-mine-when">{line.when}</span>
      </MatchLink>
    </div>
  );
}

/** Whether this day is today in the tournament's zone; false until the page runs in the browser. */
export function useIsToday(day: string, timeZone: string): boolean {
  const [today, setToday] = useState(false);
  useEffect(() => {
    const look = () => setToday(dayKey(Date.now(), timeZone) === day);
    look();
    const timer = window.setInterval(look, 60_000);
    return () => window.clearInterval(timer);
  }, [day, timeZone]);
  return today;
}

/** A day's name between two hairlines: "poniedziałek 29 czerwca", and in the browser "dziś, …". */
export function DayRule({ day, timeZone, words, opens }: { day: string; timeZone: string; words: string; opens: boolean }) {
  const today = useIsToday(day, timeZone);
  const t = useTranslations('schedule');
  // A phone opens the page at today, not at its first day, which may be some screens above.
  useEffect(() => {
    if (!today || !opens || window.innerWidth >= 1024) return;
    const top = document.querySelector('.sch-rule[data-today]')?.getBoundingClientRect().top;
    if (top !== undefined && window.scrollY < 10 && top > window.innerHeight * 0.5) window.scrollTo({ top: top - 12 });
  }, [today, opens]);
  return <h2 className="sch-rule font-logik-extended-bold" data-today={today ? '' : undefined}><span>{today ? t('today', { day: words }) : words}</span></h2>;
}
