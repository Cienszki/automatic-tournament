// A bracket round's name in plain words. Pure, so a design's model can use it without the screens.

import { t } from '../text';
import type { Season, SeasonMatch } from './season';

type Round = Pick<SeasonMatch, 'side' | 'round' | 'nextWinner'>;
type Kind = 'final' | 'finalPlain' | 'third' | 'semi' | 'quarter' | 'upperFinal' | 'lowerFinal' | 'round' | 'upper' | 'lower' | 'wildcard';

/** Which round it is: the final, the semifinals, the quarterfinals, a side's final, or its number on its side. */
function kindOf(m: Round, season: Season): Kind {
  const double = season.bracket.some((x) => x.side === 'lower');
  if (!m.nextWinner && m.side !== 'third_place') return double ? 'final' : 'finalPlain';
  if (m.side === 'third_place') return 'third';
  const final = season.bracket.find((x) => !x.nextWinner && x.side !== 'third_place');
  const intoFinal = season.bracket.filter((x) => x.nextWinner?.matchId === final?.id);
  if (double && m.nextWinner?.matchId === final?.id && (m.side === 'upper' || m.side === 'lower')) return m.side === 'upper' ? 'upperFinal' : 'lowerFinal';
  if (!double && intoFinal.length === 2) {
    if (m.nextWinner?.matchId === final?.id) return 'semi';
    if (intoFinal.some((x) => x.id === m.nextWinner?.matchId)) return 'quarter';
  }
  return m.side === 'lower' ? 'lower' : m.side === 'wildcard' ? 'wildcard' : double ? 'upper' : 'round';
}

/** A round's name: "Finał" ("Wielki finał" after a lower bracket), "Półfinał", "Ćwierćfinał", "Runda 1". */
export function roundName(m: Round, season: Season): string {
  return t(`bracket.${kindOf(m, season)}`, { n: m.round });
}

/** The same after "Zwycięzca" or "Przegrany": "półfinału", "rundy 1 górnej drabinki". */
export function roundOf(m: Round, season: Season): string {
  return t(`bracket.of.${kindOf(m, season)}`, { n: m.round });
}

/** The same after a team that comes down from it: "z rundy 1", "z finału górnej". */
export function fromRound(m: Round, season: Season): string {
  const kind = kindOf(m, season);
  return kind === 'upperFinal' ? t('bracket.fromUpperFinal') : kind === 'upper' || kind === 'lower' ? t('bracket.from', { round: t('bracket.of.round', { n: m.round }) }) : t('bracket.from', { round: roundOf(m, season) });
}

/** Where a match stands: "Grupa A", "Runda 3", "Kolejka 2", "Półfinał", in plain words, never a code. */
export function matchContext(season: Season, m: SeasonMatch): string {
  if (m.stageKind === 'bracket') return roundName(m, season);
  const unit = season.format === 'mmr-limited' ? null : season.unitOf(m)?.label;
  const group = m.groupId && season.has.groups ? season.world.groupById.get(m.groupId)?.name : null;
  return [group, unit].filter(Boolean).join(', ');
}
