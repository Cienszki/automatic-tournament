// The overview's sentences that depend on the data: an achievement's threshold, who holds it, what
// the last round or week is called.

import { fmtThreshold, type Achievement, type Tier } from '@/features/stats/domain/achievements';
import { plural } from '@/lib/plural';
import type { Format } from '../../season/season';
import { t } from '../../text';

/** The threshold somebody reached: "Co najmniej 26 zabójstw w jednej grze". */
export function achievementText(a: Achievement, tier: Tier): string {
  if (a.id === 'multi') return t(`overview.multi.${tier}`);
  const n = a.thresholds[tier];
  return a.desc.replace('{t}', fmtThreshold(a, tier)).replace(/\{([^|{}]+)\|([^|{}]+)\|([^|{}]+)\}/, (_, one: string, few: string, many: string) => plural(n, one, few, many));
}
export const holdersOf = (n: number, tier: Tier): string => t('overview.holders', { n, metal: String(tier), tier: t(`overview.tier.${tier}`) });

/** "Od ostatniej rundy", "Od ostatniej kolejki", "Od zeszłego tygodnia"; the playoffs are not a round. */
export function sinceLabel(format: Format | string, key: string | undefined): string {
  if (key === 'po') return t('overview.since.playoffs');
  return t(`overview.since.${format === 'league' ? 'matchday' : format === 'swiss' ? 'round' : 'week'}`);
}
