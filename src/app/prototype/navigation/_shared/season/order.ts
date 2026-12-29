// The order of the teams in Drużyny's selector, and so of their neighbours (arrows, a swipe):
// alphabetical (owner, 2026-12-30), so a team never changes its place.

import type { Season } from './season';
import type { Team } from './world';

export const teamsInOrder = (season: Season): Team[] => [...season.teams].sort((a, b) => a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' }));
