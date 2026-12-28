// FIXTURE: facts about teams and players that the prototype's data lacks. A team's standing in the
// tournament (out, warned, banned) with its reason, the MMR of PDL S2's players (its database holds
// only each team's average), and players' smurf accounts. Invented unless a comment says otherwise.

import type { Season } from '../season/season';
import type { Player, Team, World } from '../season/world';
import type { TournamentSlug } from '../types';

export type TeamStatus = 'verified' | 'pending' | 'rejected' | 'warning' | 'eliminated' | 'banned';
export interface Standing { status: TeamStatus; reason: string | null; /** It no longer plays: drawn without its colours. */ out: boolean }

const hash = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

const WARNED: Partial<Record<TournamentSlug, Record<string, string>>> = {
  'pdl-s2': { 'ks-bystra': 'Drużyna spóźniła się na mecz o ponad 15 minut. Drugie ostrzeżenie oznacza walkower.' },
  wiosenna: { 'gang-sylwka': 'Stand-in zagrał bez zgłoszenia. Drugie ostrzeżenie oznacza walkower.' },
  pdl: { bociarnia: 'Drużyna spóźniła się na mecz o ponad 15 minut. Drugie ostrzeżenie oznacza walkower.' },
};
const BANNED = 'Dyskwalifikacja za grę z cudzego konta. Pozostałe mecze to walkowery.';

/** In what stage the team stopped playing; null while it still can play. */
function eliminated(season: Season, team: Team): boolean {
  if (season.phase === 'over') return false; // Then the place says it all.
  const lan = season.lan;
  const place = lan?.sim.placements.find((p) => p.teamId === team.id);
  if (lan && place && !place.lan && place.round <= lan.after) return true;
  const mine = season.matchesOf(team.id);
  if (!season.stageOver || mine.some((m) => m.status !== 'done')) return false;
  // A league's lower divisions have no playoffs: they finished, nobody threw them out.
  return season.format !== 'league' || mine.some((m) => m.stageKind === 'bracket');
}

export function standingOf(season: Season, team: Team): Standing | null {
  if (!season.drawn) {
    // The two newest teams still wait to be checked, one was turned down.
    const newest = season.signedUp.slice(-4);
    const status: TeamStatus = newest.at(-1) === team || newest.at(-2) === team ? 'pending' : newest.length === 4 && newest[0] === team && season.signedUp.length > 6 ? 'rejected' : 'verified';
    return { status, reason: status === 'rejected' ? 'Dwóch graczy ma zablokowane konta Steam. Kapitan może poprawić skład do końca zapisów.' : null, out: false };
  }
  // Real: Wiosenna's three banned teams. Shown from their first walkover on.
  if (team.status === 'banned' && (season.stageOver || season.matchesOf(team.id).some((m) => m.status === 'done' && m.forfeit))) return { status: 'banned', reason: BANNED, out: true };
  if (eliminated(season, team)) return { status: 'eliminated', reason: null, out: true };
  const warned = WARNED[season.world.slug]?.[team.slug];
  return warned && season.matchesOf(team.id).some((m) => m.status === 'done') && season.phase !== 'over' ? { status: 'warning', reason: warned, out: false } : null;
}

const SPREAD = [0.16, 0.09, -0.01, -0.1, -0.14];

/** A player's MMR; in PDL S2 invented around the team's real average, so the sum agrees with it. */
export function mmrOf(world: World, player: Player): number | null {
  if (player.mmr) return player.mmr;
  const team = world.teamById.get(player.teamId);
  if (world.slug !== 'pdl-s2' || !team?.seedMmr) return null;
  const i = team.players.indexOf(player);
  const turn = hash(team.id) % 5;
  return Math.round(team.seedMmr * (1 + SPREAD[(i + turn) % 5])) + (i % 2 ? 7 : -7) * (i === 4 ? 0 : 1);
}
export const teamMmr = (world: World, team: Team): number => team.players.filter((p) => !p.substitute).reduce((s, p) => s + (mmrOf(world, p) ?? 0), 0);

/**
 * A player's other accounts, as Dota's friend ids (at most three). Invented for one player in five;
 * the ids are above any that Steam has given out, so no link leads to a stranger.
 */
export function smurfsOf(player: Player): string[] {
  const h = hash(player.id);
  if (h % 5 !== 2) return [];
  return Array.from({ length: 1 + (h >>> 5) % 3 }, (_, i) => String(4_200_000_000 + ((h >>> 3) + i * 7_919_431) % 89_000_000));
}

const STEAM_BASE = BigInt('76561197960265728');
export interface AccountLinks { id32: string; links: [string, string][] }
/** Steam, Dotabuff and OpenDota of an account, from its 17-digit id or its friend id. */
export function accountLinks(id: string): AccountLinks | null {
  if (!/^\d{5,17}$/.test(id)) return null;
  const id64 = id.length === 17 ? id : String(BigInt(id) + STEAM_BASE);
  const id32 = id.length === 17 ? String(BigInt(id) - STEAM_BASE) : id;
  return { id32, links: [['Steam', `https://steamcommunity.com/profiles/${id64}`], ['Dotabuff', `https://www.dotabuff.com/players/${id32}`], ['OpenDota', `https://www.opendota.com/players/${id32}`]] };
}

