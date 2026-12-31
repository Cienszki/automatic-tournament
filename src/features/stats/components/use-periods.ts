'use client';

// The parts of a season in words: `r1-k2` is "Runda 1 · kolejka 2" (only "Kolejka 2" when the league has
// one round), `r3` a Swiss round, `po` the playoffs, a date the week that begins on it ("8–14 czerwca").

import { useFormatter } from 'next-intl';
import { useMemo } from 'react';
import { useWords } from './stats-context';

export interface PeriodWords { label: string; short: string }

export function usePeriods(keys: readonly string[]): (key: string) => PeriodWords {
  const t = useWords();
  const format = useFormatter();
  const rounds = keys.some((k) => /^r([2-9]|\d{2,})-k/.test(k));
  return useMemo(() => (key) => {
    if (key === 'po') return { label: t('period.playoffs'), short: t('period.playoffsShort') };
    const [, r, k] = /^r(\d+)(?:-k(\d+))?$/.exec(key) ?? [];
    if (k) return rounds ? { label: t('period.both', { r, k }), short: t('period.bothShort', { r, k }) } : { label: t('period.matchday', { k }), short: t('period.matchdayShort', { k }) };
    if (r) return { label: t('period.round', { r }), short: t('period.roundShort', { r }) };
    // A week by its Monday. Noon, so that no time zone moves the day.
    const [from, to] = [new Date(`${key}T12:00:00Z`), new Date(Date.parse(`${key}T12:00:00Z`) + 6 * 864e5)];
    const day = { day: 'numeric', month: 'long', timeZone: 'UTC' } as const;
    return { label: format.dateTimeRange(from, to, day), short: format.dateTime(from, { ...day, month: 'short' }) };
  }, [t, format, rounds]);
}
