// The LAN qualifier (PDL S2) in the shape the live components draw (src/components/format-preview):
// the matches played so far and the rest projected as "to be decided".

import { realFormat, type FormatSim, type FPTeam } from '@/components/format-preview/model';
import type { LQMatch } from '@/lib/lan-qualifier/engine';
import { seedOrder, toLQ } from '../fixtures/continue';
import type { Season } from './season';

export interface LanView { sim: FormatSim; /** Rounds that are completely played. */ after: number; teams: FPTeam[] }

const kept = new WeakMap<object, LanView | null>();

export function lanView(season: Season): LanView | null {
  const hit = kept.get(season.cut);
  if (hit !== undefined) return hit;
  const { world } = season;
  const field = seedOrder(world.teams.filter((x) => x.group));
  const teams = field.map((x, i): FPTeam => ({ id: x.id, name: x.name, logoUrl: x.logoUrl ?? undefined, seed: i + 1, seedMmr: x.seedMmr ?? undefined }));
  const real: LQMatch[] = season.matches.filter((m) => m.lqStage).map((m) => toLQ({ ...m, scoreA: m.scoreA ?? 0, scoreB: m.scoreB ?? 0 }, m.status === 'done' || m.status === 'bye'));
  const seen = new Set(real.flatMap((m) => [m.a, m.b]));
  let view: LanView | null = null;
  // The projection throws on a field it cannot pair; the plain table is shown then.
  try { view = { ...realFormat(teams, world.bundle.lanGroupA, real, { advanced: advancedOf(season, seen) }), teams }; } catch { view = null; }
  kept.set(season.cut, view);
  return view;
}

/** Who went from the Swiss part to the Final: known once the Final is paired. */
function advancedOf(season: Season, seen: ReadonlySet<string | null>): string[] | null {
  const finalists = new Set(season.matches.filter((m) => m.lqStage === 'F').flatMap((m) => [m.a, m.b]));
  const list = [...finalists].filter((id): id is string => !!id && seen.has(id) && !season.world.bundle.lanGroupA.includes(id));
  return list.length === 2 ? list : null;
}
