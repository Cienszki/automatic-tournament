// The heroes on the radar that leads to Przygotowanie do meczu (NAVIGATION.md section 15): those the
// next opponent plays most. A team with too few games of its own, or no opponent at all, leaves the
// season's most played heroes on it.

import type { Model } from './model';

const SHOWN = 3;

export function radarHeroes(model: Model, rivalId: string | null | undefined): number[] {
  const known = (list: readonly { heroId: number }[] | undefined) => (list ?? []).map((h) => h.heroId).filter((id) => id > 0);
  const theirs = known(rivalId ? model.teamById.get(rivalId)?.heroPicks : undefined);
  const all = () => known([...model.heroes].sort((a, b) => b.picks - a.picks || b.contest - a.contest));
  return (theirs.length >= SHOWN ? theirs : all()).slice(0, SHOWN);
}
