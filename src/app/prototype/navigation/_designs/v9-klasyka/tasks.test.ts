import { describe, expect, it } from 'vitest';
import { timeConfirmed } from '../../_shared/fixtures/myteam';
import { personaOf } from '../../_shared/fixtures/persona';
import { seasonAt } from '../../_shared/season/season';
import { aBundle, day } from '../../_shared/season/testing';
import { DAY, HOUR } from '../../_shared/season/time';
import { buildWorld } from '../../_shared/season/world';
import { tasksOf } from './tasks';

// Two groups of two (days 0 to 8), then a final on day 20; sign-ups from day -20 to day -10. The
// captain's team is the one of the match live on match day (here Czerwoni, "red").
const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });
const none = { lineup: null, available: false };
const captain = personaOf(world, 'captain', false);
const ids = (n: number, who = captain, state = none) => tasksOf(at(n), who, state).map((x) => x.id);

describe('a captain’s tasks', () => {
  it('asks for the line-up and the availability before the next match, each with its deadline', () => {
    const season = at(6, 1); // Under two days ahead the captains have always agreed on the time.
    const list = tasksOf(season, captain, none);
    const m3 = season.match('m3')!;
    const roster = list.find((x) => x.id === 'roster')!;
    const availability = list.find((x) => x.id === 'availability')!;
    expect([roster.match?.id, roster.done, roster.due]).toEqual(['m3', false, m3.at! - HOUR]);
    expect([availability.done, availability.due]).toEqual([false, Math.max(season.now + 6 * HOUR, m3.at! - 2 * DAY)]);
  });
  it('asks to answer the rival’s time only while it is not confirmed', () => {
    const season = at(5);
    const m3 = season.match('m3')!;
    expect(ids(5).includes('time')).toBe(m3.at !== null && !timeConfirmed(m3, season.now));
    // Two days before the match the time is always confirmed.
    expect(ids(7)).not.toContain('time');
  });
  it('asks to confirm a result for a day after the match', () => {
    const m1 = at(0, 6).match('m1')!;
    expect(tasksOf(at(0, 6), captain, none).find((x) => x.id === 'result')?.due).toBe(m1.end + DAY);
    expect(ids(2)).not.toContain('result');
  });
  it('marks a task done from what the browser keeps', () => {
    const list = tasksOf(at(5), captain, { lineup: ['a', 'b', 'c', 'd', 'e'], available: true, time: true, result: true });
    expect(list.every((x) => x.done)).toBe(true);
  });
  it('asks to confirm the squad during sign-ups, until they close', () => {
    const list = tasksOf(at(-15), captain, none);
    expect(list.map((x) => [x.id, x.due])).toEqual([['squad', at(-15).registration.closes]]);
  });
  it('gives a player only their own availability, and a guest nothing', () => {
    expect(ids(5, personaOf(world, 'player', false))).toEqual(['availability']);
    expect(ids(5, personaOf(world, 'guest', false))).toEqual([]);
  });
  it('has nothing left once the team has played its last match', () => {
    expect(ids(25)).toEqual([]);
  });
});
