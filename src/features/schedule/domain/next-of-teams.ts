// Each team's next match, for "Twój następny mecz": the page is the same for everybody, so it says
// for which teams a match is the next one, and the browser of a player shows it to them. Pure.

import type { Season, SeasonMatch } from './season';

/** The first match to come with a time, by team id. */
export function nextOfTeams(season: Season): Map<string, SeasonMatch> {
  const out = new Map<string, SeasonMatch>();
  for (const m of season.matches) {
    if (m.status !== 'upcoming' || m.at === null) continue;
    for (const id of [m.a, m.b]) if (id && (out.get(id)?.at ?? Infinity) > m.at) out.set(id, m);
  }
  return out;
}
