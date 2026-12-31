'use client';

// The parts of a season in words: `r1-k2` is "Runda 1 · kolejka 2" (only "Kolejka 2" when the league has
// one round), `r3` a Swiss round, `po` the playoffs, a date the week that begins on it ("8–14 cze").

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { formatDay, formatDays } from '@/platform/format/dates';
import { useWords } from './stats-context';

export interface PeriodWords { label: string; short: string }

export function usePeriods(keys: readonly string[]): (key: string) => PeriodWords {
  const t = useWords();
  const locale = useLocale();
  const rounds = keys.some((k) => /^r([2-9]|\d{2,})-k/.test(k));
  return useMemo(() => (key) => {
    if (key === 'po') return { label: t('period.playoffs'), short: t('period.playoffsShort') };
    const [, r, k] = /^r(\d+)(?:-k(\d+))?$/.exec(key) ?? [];
    if (k) return rounds ? { label: t('period.both', { r, k }), short: t('period.bothShort', { r, k }) } : { label: t('period.matchday', { k }), short: t('period.matchdayShort', { k }) };
    if (r) return { label: t('period.round', { r }), short: t('period.roundShort', { r }) };
    // A week by its Monday. Noon, so that no time zone moves the day.
    const [from, to] = [new Date(`${key}T12:00:00Z`), new Date(Date.parse(`${key}T12:00:00Z`) + 6 * 864e5)];
    // formatDays joins the words itself: Intl's own range puts other spaces round its dash in Node than in
    // a browser, and the page would not match its HTML.
    const zone = { locale, timeZone: 'UTC' };
    return { label: formatDays(from, to, 'short', zone), short: formatDay(from, 'short', zone) };
  }, [t, locale, rounds]);
}
