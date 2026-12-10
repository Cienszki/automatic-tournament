// The moments of a world, kept: choosing one walks every match.

import type { StateKey } from '../types';
import type { World } from '../season/world';
import { momentOf as choose } from './moments';

const kept = new WeakMap<World, Partial<Record<StateKey, number>>>();
export function momentOf(world: World, state: StateKey): number {
  const mine = kept.get(world) ?? {};
  kept.set(world, mine);
  return (mine[state] ??= choose(world, state));
}
