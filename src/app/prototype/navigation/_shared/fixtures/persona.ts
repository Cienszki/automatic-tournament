// FIXTURE: who the visitor is. People are chosen by rule from the tournament's own teams and
// public nicknames; no account, no e-mail, nothing from the database of users.

import type { UserKey } from '../types';
import type { Player, Team, World, WorldMatch } from '../season/world';
import { momentOf } from './momentsOfWorld';

export interface Persona {
  key: UserKey;
  /** Null for a guest. */
  name: string | null;
  avatar: string | null;
  discord: string | null;
  /** The player and the team of a player or a captain; null for the others, and for a player during registration. */
  player: Player | null;
  team: Team | null;
  isCaptain: boolean;
  isCaster: boolean;
  isOrganizer: boolean;
}

/** The match that is live on match day: the fixtures of the live match and of the persona hang on it. */
export function matchdayMatch(world: World): WorldMatch {
  const at = momentOf(world, 'matchday');
  return world.matches.find((m) => m.games.some((g) => g.start <= at && g.end > at)) ?? world.matches[0];
}

/** A player and a captain belong to a team of the match that is live on match day. */
export function personaTeam(world: World): Team {
  const m = matchdayMatch(world);
  return world.teamById.get(m.a ?? '') ?? world.teams[0];
}

const none = { player: null, team: null, isCaptain: false, isCaster: false, isOrganizer: false };

export function personaOf(world: World, key: UserKey, registration: boolean): Persona {
  if (key === 'guest') return { key, name: null, avatar: null, discord: null, ...none };
  const team = personaTeam(world);
  const captain = team.players.find((p) => p.role === 'Hard Support') ?? team.players[0];
  const player = team.players.find((p) => p.role === 'Mid' && p !== captain) ?? team.players[1] ?? captain;
  const person = (p: Player, over: Partial<Persona>): Persona => ({ key, name: p.name, avatar: p.avatar, discord: `@${p.slug}`, ...none, ...over });
  if (key === 'captain') return person(captain, { player: captain, team, isCaptain: true });
  if (key === 'player') return person(player, registration ? {} : { player, team });
  // A caster and an organizer are players of the last two teams, who here only cast and organize.
  const other = [...world.teams].reverse().filter((x) => x.id !== team.id && x.players.length > 2);
  if (key === 'caster') return person(other[0].players[1], { isCaster: true });
  return person((other[1] ?? other[0]).players[2], { isOrganizer: true });
}
