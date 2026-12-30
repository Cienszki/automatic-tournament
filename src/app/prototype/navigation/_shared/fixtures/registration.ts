// How many places a tournament has while teams sign up: the organizer's limit (Wiosenna: 32), or none. A
// tournament without a limit shows only how many teams are in.

import type { World } from '../season/world';

export function limitOf(world: World): number | null {
  const limit = world.bundle.config.maxTeams;
  return typeof limit === 'number' && limit > 0 ? Math.max(limit, world.teams.length) : null;
}
