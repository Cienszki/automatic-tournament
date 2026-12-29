// FIXTURE: how many places a tournament has while teams sign up. The organizer's limit where the
// tournament sets one (Wiosenna: 32); otherwise the number of teams it ended with, which the
// prototype treats as its limit.

import type { World } from '../season/world';

export function placesOf(world: World): number {
  const limit = world.bundle.config.maxTeams;
  return typeof limit === 'number' && limit > 0 ? Math.max(limit, world.teams.length) : world.teams.length;
}
