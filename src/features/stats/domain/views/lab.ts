// Laboratorium: every player, team and hero with enough games, with a value for each axis. Pure.

import { LAB_AXES, type LabKind } from '../lab';
import type { Model } from '../model';
import { short } from './leaders';

/** Whose (a hero by its number), then a value for each axis of the kind, in the order of LAB_AXES. */
export type LabRow = [id: string, ...values: number[]];
export type LabView = Record<LabKind, LabRow[]>;

const rowsOf = <E>(list: readonly E[], axes: readonly { get: (e: E) => number }[], id: (e: E) => string): LabRow[] =>
  list.map((e): LabRow => [id(e), ...axes.map((a) => { const v = a.get(e); return Number.isFinite(v) ? short(v) : 0; })]);

export const labView = (model: Model): LabView => ({
  players: rowsOf(model.players.filter((p) => p.games > 0 && p.games >= model.minGames), LAB_AXES.players, (p) => p.id),
  teams: rowsOf(model.teams.filter((t) => t.games.length >= 2), LAB_AXES.teams, (t) => t.id),
  heroes: rowsOf(model.heroes.filter((h) => h.picks >= 2), LAB_AXES.heroes, (h) => String(h.heroId)),
});
