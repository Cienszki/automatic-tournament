// The order of the teams in Drużyny's selector, and so of their neighbours (arrows, a swipe). Chosen in
// the picker by TeamsPage; one value for the whole prototype.

import type { Season } from './season';
import type { Team } from './world';

export const TEAM_ORDERS = ['Alfabetycznie', 'Według tabeli', 'Według zapisów'] as const;
let order = 1;
export const setTeamOrder = (n: number): void => { order = n; };

const byName = (a: Team, b: Team) => a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' });
export function teamsInOrder(season: Season): Team[] {
  if (order === 2) return season.teams;
  if (order === 3) return [...season.teams].sort((a, b) => a.registeredAt - b.registeredAt || byName(a, b));
  return [...season.teams].sort(byName);
}
