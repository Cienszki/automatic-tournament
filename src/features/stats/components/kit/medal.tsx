'use client';

// A medal's ring and words, for Osiągnięcia and Przegląd.

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { useStatistic } from '../stats-context';

export const metal = (tier: number) => `var(--metal-${tier})`;
/** The ring's length: its radius is 46. */
const TURN = 2 * Math.PI * 46;

/** A ring of three parts: bronze, silver, gold; the ones somebody has are lit. */
export function Ring({ byTier, width = 5 }: { byTier: readonly number[]; width?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100">
      {byTier.map((n, k) => <circle key={k} cx={50} cy={50} r={46} fill="none" strokeWidth={width} style={{ stroke: n ? metal(k) : 'var(--line-strong)' }} strokeDasharray={`${(TURN / 3 - 2.6).toFixed(2)} ${TURN.toFixed(2)}`} strokeDashoffset={(-(TURN / 3) * k - 1.3).toFixed(2)} />)}
    </svg>
  );
}

/** What an achievement asks for at one of its metals. */
export function useAsked(): (id: string, thresholds: readonly number[], tier: number) => string {
  const s = useStatistic();
  const locale = useLocale();
  return useMemo(() => {
    const thousands = new Intl.NumberFormat(locale);
    return (id, thresholds, tier) => {
      const n = thresholds[tier];
      return s(`achievement.${id}.text`, { t: n >= 1000 ? `${thousands.format(n / 1000)}k` : String(n), n, tier: String(tier) });
    };
  }, [s, locale]);
}
