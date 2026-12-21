import { describe, expect, it } from 'vitest';
import { seasonAt } from '../../_shared/season/season';
import { aBundle, day } from '../../_shared/season/testing';
import { buildWorld } from '../../_shared/season/world';
import { FASTEST_WIN, startRecords } from './startRecords';

// Every match has two games: the radiant carry kills 10 in the first and 12 in the second; every game lasts 30:00.
const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });

describe('Ostatnie rekordy', () => {
  it('names the record, its value, its holder, its match and the record it beat', () => {
    const kills = startRecords(at(21), 20).find((r) => r.key === 'kills')!;
    expect(kills.label).toBe('Zabójstwa');
    expect(kills.text).toBe('12');
    expect(kills.holder).toMatchObject({ kind: 'player', name: 'red carry' });
    expect(kills.holder.kind === 'player' && kills.holder.team?.id).toBe('red');
    expect(kills.match?.id).toBe('m1');
    expect(kills.opponent?.id).toBe('blue');
    expect(kills.beaten).toMatchObject({ text: '10', holder: 'red carry' });
  });
  it('has the fastest win as a team record, and nothing beaten by the first game of its kind', () => {
    const fastest = startRecords(at(21), 20).find((r) => r.key === 'fastestWin')!;
    expect(fastest.label).toBe(FASTEST_WIN);
    expect(fastest.text).toBe('30:00');
    expect(fastest.holder).toMatchObject({ kind: 'team', name: 'Czerwoni' });
    expect(fastest.beaten).toBeNull();
  });
  it('lists the newest first and knows nothing of games still to come', () => {
    const list = startRecords(at(21), 20);
    expect(list.map((r) => r.at)).toEqual([...list.map((r) => r.at)].sort((a, b) => b - a));
    expect(startRecords(at(0, 3)).every((r) => r.at <= day(0, 3))).toBe(true);
    expect(startRecords(at(-15))).toEqual([]);
  });
});
