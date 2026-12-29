// What every page of Drużyny reads, kept out of the page files so a test can run it (a page file may
// export only what Next expects). The rows and the statistics come from the cached queries; the season
// is put together once per render, however many layouts and pages ask for it. Null means "no such
// public tournament, team or player": the page answers not-found.

import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import { hrefOf, type Place } from '@/features/site';
import { deriveModel, heroIcon, heroImg, heroName } from '@/features/stats';
import { getCachedDataset } from '@/features/stats/queries';
import {
  bandTeams, findPlayer, findTeam, heroesOf, heroesOfPlayer, nameFits, playerPage, signUps, takesPart, teamPage, teamsSeason,
  type BandTeam, type HeroFaces, type NameFits, type PlayerPage, type Season, type SignUps, type TeamPage, type Words,
} from '@/features/teams';
import { getTeams } from '@/features/teams/queries';
import { tournamentHref, type TournamentShellRow } from '@/features/tournaments';
import { formatDate } from '@/platform/format';
import { loadShell } from '../../load-shell';

type Shell = Pick<TournamentShellRow, 'locale' | 'timeZone'>;

/** "śr 05.02, 18:00" */
const whenOf = (shell: Shell) => (iso: string) =>
  `${formatDate(iso, 'weekdayShort', shell).replace('.', '')} ${formatDate(iso, 'dayNumeric', shell)}, ${formatDate(iso, 'time', shell)}`;

async function wordsOf(shell: Shell): Promise<Words> {
  const t = await getTranslations({ locale: shell.locale, namespace: 'teamPage.rounds' });
  const [matchday, round] = (['matchday', 'round'] as const).map((key) => (n: number) => t(key, { n }));
  return { date: (iso) => formatDate(iso, 'dayNumeric', shell), when: whenOf(shell), matchday, round, bracket: (r) => r.name ?? t(r.kind, { n: r.n }) };
}

export const loadSeason = cache(async (slug: string) => {
  const shell = await loadShell(slug);
  if (!shell) return null;
  const [rows, dataset] = await Promise.all([getTeams(shell.id), getCachedDataset(shell.id)]);
  const season = teamsSeason({
    rows, model: dataset && deriveModel(dataset), format: shell.formatPreset, status: shell.status, coaches: shell.settings.teams.coachMode !== 'disabled',
  });
  return { shell, season };
});

export interface TeamsLayoutData { teams: BandTeam[]; signUps: SignUps | null; registerHref: string; mmrCap: number | null }

/** What stays while the visitor goes from team to team: the band and the sign-ups. */
export async function loadTeamsLayout(slug: string): Promise<TeamsLayoutData | null> {
  const loaded = await loadSeason(slug);
  if (!loaded) return null;
  const { shell, season } = loaded;
  return {
    teams: bandTeams(season, shell.locale, shell.theme),
    signUps: signUps(season, shell.settings.registration, whenOf(shell)),
    registerHref: tournamentHref(shell, '/register'),
    mmrCap: shell.settings.teams.mmrCap ?? null,
  };
}

const facesOf = (heroes: readonly number[]): HeroFaces =>
  Object.fromEntries(heroes.map((id) => [id, { name: heroName(id), img: heroImg(id) ?? null, icon: heroIcon(id) ?? null }]));

export interface TeamData { page: TeamPage; faces: HeroFaces; fits: NameFits; drawn: boolean; played: boolean }

const teamData = cache(async (slug: string, teamId: string): Promise<TeamData | null> => {
  const loaded = await loadSeason(slug);
  if (!loaded) return null;
  const { shell, season } = loaded;
  const page = teamPage(season, await wordsOf(shell), teamId);
  return { page, faces: facesOf(heroesOf(page)), fits: nameFits(shell.theme, page.players.map((p) => p.name)), drawn: season.drawn, played: season.model !== null };
});

/** The team an address names; null when the tournament has none of it. */
export async function loadTeam(slug: string, address: string): Promise<TeamData | null> {
  const loaded = await loadSeason(slug);
  const team = loaded && findTeam(loaded.season, address);
  return team ? teamData(slug, team.id) : null;
}

/** The team Drużyny opens with: the first of the band. Null in a tournament where no team takes part. */
export async function loadFirstTeam(slug: string): Promise<TeamData | null> {
  const first = (await loadTeamsLayout(slug))?.teams.find(takesPart);
  return first ? teamData(slug, first.id) : null;
}

export interface PlayerData { page: PlayerPage; teamName: string; faces: HeroFaces; fits: NameFits }

/** Where an address of a team or a player leads: its page, another address (an old one), or nowhere. */
export type Found<T> = { data: T; href: string } | { moved: string } | null;

function addresses(loaded: { shell: TournamentShellRow; season: Season }) {
  const href = (place: Place) => hrefOf(tournamentHref(loaded.shell), place);
  return { team: (slug: string) => href({ kind: 'team', id: slug }), player: (team: string, id: string) => href({ kind: 'player', team, id }) };
}

/** A team's page, or the address to go to when the visitor came by its id (every address before WP-09e). */
export async function loadTeamAddress(slug: string, address: string): Promise<Found<{ name: string }>> {
  const loaded = await loadSeason(slug);
  const team = loaded && findTeam(loaded.season, address);
  if (!loaded || !team) return null;
  const own = loaded.season.slugOf.get(team.id)!;
  const href = addresses(loaded).team(own);
  return address === own ? { data: { name: team.name }, href } : { moved: href };
}

/** The readable address of a team, or of a player in it, whatever name or id an address gives them; null for nobody. */
export async function loadReadable(slug: string, team: string, player?: string): Promise<string | null> {
  const found = player === undefined ? await loadTeamAddress(slug, team) : await loadPlayer(slug, team, player);
  return found && ('moved' in found ? found.moved : found.href);
}

/** A player's panel. One who left the team has no panel in it: their old address leads to the team. */
export async function loadPlayer(slug: string, teamAddress: string, address: string): Promise<Found<PlayerData>> {
  const loaded = await loadSeason(slug);
  const team = loaded && findTeam(loaded.season, teamAddress);
  const member = team && findPlayer(loaded.season, team.id, address);
  if (!loaded || !team || !member) return null;
  const { shell, season } = loaded;
  const href = addresses(loaded);
  const teamSlug = season.slugOf.get(team.id)!;
  if (member.leftAt !== null) return { moved: href.team(teamSlug) };
  const own = season.playerSlugOf.get(member.id)!;
  if (teamAddress !== teamSlug || address !== own) return { moved: href.player(teamSlug, own) };
  const page = playerPage(season, await wordsOf(shell), member);
  return { data: { page, teamName: team.name.trim(), faces: facesOf(heroesOfPlayer(page)), fits: nameFits(shell.theme, [page.name]) }, href: href.player(teamSlug, own) };
}
