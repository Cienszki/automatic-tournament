// What every page of Statystyki reads, kept out of the page files so a test can run it. The season's
// statistics are the cached dataset's; who is who, the addresses and the colours are Drużyny's own season
// (../teams/load), so that both sections name and paint a team alike. Everything is put together once per
// render, however many layouts and pages ask for it. Null means "no such public tournament".

import { cache } from 'react';
import { heroName, statsDirectory, type Model, type StatsDirectory, type StatsLinks } from '@/features/stats';
import { teamDirectory } from '@/features/teams';
import { asText, headingRuler, type TournamentShellRow } from '@/features/tournaments';
import type { Ruler } from '@/platform/text';
import { loadSeason } from '../teams/load';

export interface StatsData {
  shell: TournamentShellRow;
  /** Null before the first counted game. */
  model: Model | null;
  format: string;
  links: StatsLinks;
  /** Each team's next opponent, and the opponent in the season's next match. */
  rivals: ReadonlyMap<string, string>;
  next: string | null;
}

export const loadStats = cache(async (slug: string): Promise<StatsData | null> => {
  const loaded = await loadSeason(slug);
  if (!loaded) return null;
  const { shell, season } = loaded;
  const teams = new Map(teamDirectory(season, shell.locale).map((t) => [t.id, { slug: t.slug, color: t.color }]));
  // One who left has no page of their own any more: the one still on a roster counts.
  const members = new Map(season.rows.members.filter((m) => m.kind !== 'coach' && m.leftAt === null && m.steamId64).map((m) => [m.steamId64!, m]));
  const matches = new Map(season.schedule.season.matches.map((m) => [m.id, m.slug]));
  const { nextOf } = season.schedule;
  return {
    rivals: new Map([...nextOf].flatMap(([team, m]) => { const rival = m.a === team ? m.b : m.a; return rival ? [[team, rival] as const] : []; })),
    next: [...nextOf.values()][0]?.b ?? null,
    shell, model: season.model, format: season.schedule.season.format,
    links: {
      team: (id) => teams.get(id) ?? null,
      player: (id) => { const m = members.get(id); const own = m && season.playerSlugOf.get(m.id); return m && own ? { slug: own, team: m.teamId } : null; },
      match: (id) => matches.get(id) ?? null,
    },
  };
});

/** The season as it was played, for the pages that need a game to show anything; null when there is none yet. */
export async function loadPlayed(slug: string): Promise<(StatsData & { model: Model }) | null> {
  const data = await loadStats(slug);
  return data?.model ? { ...data, model: data.model } : null;
}

const NOBODY: StatsDirectory = { format: '', people: [], clubs: [], heroes: {} };

export function directoryOf({ model, links, format }: StatsData): StatsDirectory {
  return model ? statsDirectory(model, links, format, heroName) : NOBODY;
}

/** How wide a text is in the headings' font and in the page's own, for the browser. */
export const rulersOf = ({ theme }: TournamentShellRow): { heading: Ruler; text: Ruler } => ({ heading: headingRuler(theme, 'name'), text: headingRuler(asText(theme), 'name') });

/** What all pages of the section share, for their layout and for its own address (/api/v1/stats/section). */
export const sectionOf = (data: StatsData) => ({ directory: directoryOf(data), rulers: rulersOf(data.shell) });
