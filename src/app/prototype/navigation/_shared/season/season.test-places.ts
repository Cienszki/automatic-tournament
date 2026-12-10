// Every place a season can name, for the tests.

import type { Place } from '../places';
import type { Season } from './season';
import { sections } from './search';
import { statsPages } from './resolve';

export const seasonPlaces = (s: Season): Place[] => [
  ...sections(s).map((x) => x.place), ...s.teams.map((x) => x.place), ...s.players.map((p) => p.place), ...s.matches.map((m) => m.place), ...s.tables.map((x) => x.group.place),
  ...s.units.map((u) => u.place), ...statsPages(s).map((p) => p.place),
];
