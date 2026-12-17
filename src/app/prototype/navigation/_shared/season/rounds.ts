// A bracket round's name in plain words. Pure, so a design's model can use it without the screens.

import { t } from '../text';
import type { Season, SeasonMatch } from './season';

/** A round's name: the final, the semifinals, or its number on its side. */
export function roundName(m: Pick<SeasonMatch, 'side' | 'round' | 'nextWinner'>, season: Season): string {
  if (!m.nextWinner && m.side !== 'third_place') return t('bracket.final');
  if (m.side === 'third_place') return t('bracket.third');
  const final = season.bracket.find((x) => !x.nextWinner && x.side !== 'third_place');
  const intoFinal = season.bracket.filter((x) => x.nextWinner?.matchId === final?.id);
  const double = season.bracket.some((x) => x.side === 'lower');
  if (!double && intoFinal.length === 2 && m.nextWinner?.matchId === final?.id) return t('bracket.semi');
  return t(m.side === 'lower' ? 'bracket.lower' : m.side === 'wildcard' ? 'bracket.wildcard' : double ? 'bracket.upper' : 'bracket.round', { n: m.round });
}
