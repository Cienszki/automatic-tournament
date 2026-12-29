// What the layout around every page of Drużyny gives the browser once: the band's teams, how wide their
// names are in the tournament's fonts (so that each is drawn as large as its box allows from the first
// paint, before any font has loaded), and the sign-ups' numbers. Pure; plain JSON.

import { asText, nameWidths } from '@/features/tournaments';
import type { Theme } from '@/platform/db/schema/json';
import { lettersOf, shortName } from '@/platform/text';
import { teamDirectory, type TeamHeader } from './directory';
import type { Season } from './season';
import { takesPart } from './status';

/** The narrowest box a text fits, in ems (a multiple of its font size). */
export interface TeamFit {
  /** The name in capitals in the heading font, on one or two lines, and on one. */
  title: number;
  line: number;
  /** The name in bold text. */
  text: number;
  /** The name along a stripe: bold capitals, spaced. */
  stripe: number;
  motto: number;
  /** The letters that stand for a missing logo: in the heading font (a stripe), and in bold text (a small crest). */
  letters: number;
  lettersText: number;
}

export interface BandTeam extends TeamHeader {
  short: string;
  fit: TeamFit;
  /** The line-up's names in addresses, in its order: ← and → go through them. */
  players: string[];
}

const round = (n: number) => Math.round(n * 100) / 100;

function fitOf(theme: Theme, team: TeamHeader, short: string): TeamFit {
  const caps = team.name.toUpperCase();
  const text = asText(theme);
  const title = nameWidths(theme, 'name', caps);
  return {
    title: round(title.two), line: round(title.one), text: round(nameWidths(text, 'name', team.name).one),
    stripe: round(nameWidths(text, 'name', caps, 0.1).one), motto: round(nameWidths(text, 'name', team.motto ?? '').one),
    letters: round(nameWidths(theme, 'name', lettersOf(short)).one), lettersText: round(nameWidths(text, 'name', lettersOf(short)).one),
  };
}

export function bandTeams(season: Season, locale: string, theme: Theme): BandTeam[] {
  return teamDirectory(season, locale).map((team) => {
    const short = shortName(team.name, team.tag);
    return { ...team, short, fit: fitOf(theme, team, short), players: (season.rosters.get(team.id) ?? []).map((m) => season.playerSlugOf.get(m.id)!) };
  });
}

/** How wide the names of the people on a page are, by name: in bold text, and in the heading font's capitals. */
export type NameFits = Record<string, { text: number; title: number }>;

export function nameFits(theme: Theme, names: readonly string[]): NameFits {
  const text = asText(theme);
  return Object.fromEntries(names.map((name) => [name, { text: round(nameWidths(text, 'name', name).one), title: round(nameWidths(theme, 'name', name.toUpperCase()).one) }]));
}

export interface SignUps {
  taken: number;
  /** How many places there are; null when the organizer set no limit. */
  places: number | null;
  /** When the sign-ups end, while they are open: in words, and for the time left. */
  closes: { at: string; when: string } | null;
  open: boolean;
}

export interface Registration { enabled: boolean; maxTeams?: number; closesAt?: string }

/** The sign-ups, until the first matches are paired. A page is kept between visits, so what depends on the clock is left to the browser. */
export function signUps(season: Season, registration: Registration, when: (iso: string) => string): SignUps | null {
  if (season.drawn) return null;
  const { enabled, maxTeams, closesAt } = registration;
  const open = enabled && season.status === 'registration';
  return {
    taken: season.rows.teams.filter(takesPart).length, places: maxTeams ?? null, open,
    closes: open && closesAt ? { at: closesAt, when: when(closesAt) } : null,
  };
}
