// Each team's next match, for "Twój następny mecz": the page is the same for everybody, so it says
// for which teams a match is the next one, and the browser of a player shows it to them. Pure.

import { matchesAhead } from './steps';
import type { Season, SeasonMatch } from './season';

/** By team id: its first match among those the schedule itself calls next (`matchesAhead`). */
export function nextOfTeams(season: Season): Map<string, SeasonMatch> {
  const out = new Map<string, SeasonMatch>();
  for (const m of matchesAhead(season)) for (const id of [m.a, m.b]) if (id && !out.has(id)) out.set(id, m);
  return out;
}
