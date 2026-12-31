// What Przygotowanie do meczu reads, kept out of the page files so a test can run it: the season's teams
// and matches as Drużyny and Terminarz know them, their stand-ins, and each team's Elo. The games
// themselves (the season's statistics) the browser asks for once the page shows. Null means "no such
// public tournament".

import { cache } from 'react';
import { prepContext, type PrepContext } from '@/features/draft-prep';
import { getStandins } from '@/features/draft-prep/queries';
import { momentWords } from '@/features/schedule';
import { allHeroes, eloNow, heroName, type StatsDirectory } from '@/features/stats';
import { takesPart, teamDirectory, type Season } from '@/features/teams';
import type { TournamentShellRow } from '@/features/tournaments';
import { loadSeason } from '../teams/load';

/** A team's Elo before its first game. */
const START_ELO = 1500;

function matchesOf(season: Season) {
  const { matches, ...dates } = season.schedule.season;
  return matches.filter((m) => m.a && m.b && m.status !== 'bye').map((m) => ({
    id: m.id, a: m.a!, b: m.b!, bestOf: m.bestOf, at: m.at, deadline: m.deadline, when: m.at === null ? null : momentWords(m.at, dates), done: m.status === 'done', ended: m.end,
  }));
}

export const loadPrep = cache(async (slug: string): Promise<{ shell: TournamentShellRow; context: PrepContext } | null> => {
  const loaded = await loadSeason(slug);
  if (!loaded) return null;
  const { shell, season } = loaded;
  const elo = season.model ? eloNow(season.model) : new Map<string, number>();
  const signed = new Map(season.rows.teams.map((t, i) => [t.id, i]));
  const teams = teamDirectory(season, shell.locale).filter(takesPart)
    .map(({ id, slug: name, name: title, tag, logo, color }) => ({ id, slug: name, name: title, tag, logo, color, elo: Math.round(elo.get(id) ?? START_ELO) }))
    // The order of the sign-ups, as the live tool lists them.
    .sort((a, b) => signed.get(a.id)! - signed.get(b.id)!);
  return { shell, context: prepContext({ dates: { locale: shell.locale, timeZone: shell.timeZone }, teams, members: season.rows.members, matches: matchesOf(season), standins: await getStandins(shell.id) }) };
});

/** The pages of Statystyki know the season's people by id; preparation has its own teams and needs only the heroes' names. */
export const NO_DIRECTORY: StatsDirectory = { format: '', people: [], clubs: [], heroes: Object.fromEntries(allHeroes().map((id) => [id, heroName(id)])) };
