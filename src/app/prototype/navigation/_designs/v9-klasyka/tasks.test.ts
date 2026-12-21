import { describe, expect, it } from 'vitest';
import { personaOf } from '../../_shared/fixtures/persona';
import { seasonAt } from '../../_shared/season/season';
import { aBundle, day } from '../../_shared/season/testing';
import { DAY, HOUR } from '../../_shared/season/time';
import { buildWorld } from '../../_shared/season/world';
import { tasksOf } from './tasks';

// Two groups of two (days 0 to 8), then a final on day 20. The captain's team is the one of the
// match live on match day (here Czerwoni, "red").
const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });
const none = { lineup: null, available: false };

describe('a captain’s tasks', () => {
  it('asks for the line-up and the availability before the next match, each with its deadline', () => {
    const season = at(5);
    const captain = personaOf(world, 'captain', false);
    const list = tasksOf(season, captain, none);
    expect(list.map((x) => [x.id, x.match.id, x.done])).toEqual([['roster', 'm3', false], ['availability', 'm3', false]]);
    const m3 = season.match('m3')!;
    expect(list[0].due).toBe(m3.at! - HOUR);
    expect(list[1].due).toBe(Math.max(season.now + 6 * HOUR, m3.at! - 2 * DAY));
  });
  it('marks a task done from what the browser keeps', () => {
    const list = tasksOf(at(5), personaOf(world, 'captain', false), { lineup: ['a', 'b', 'c', 'd', 'e'], available: true });
    expect(list.every((x) => x.done)).toBe(true);
  });
  it('has nothing for a guest', () => {
    expect(tasksOf(at(5), personaOf(world, 'guest', false), none)).toEqual([]);
  });
});
