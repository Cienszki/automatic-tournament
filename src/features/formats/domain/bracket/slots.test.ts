import { describe, expect, it } from 'vitest';
import { isClosedSlot, isOpenSlot, slotCandidates, type SlotMatch } from './slots';

const m = (id: string, over: Partial<SlotMatch>): SlotMatch => ({ id, a: null, b: null, winnerId: null, status: 'upcoming', feeders: { a: null, b: null }, ...over });
const from = (matchId: string, result: 'winner' | 'loser' = 'winner') => ({ matchId, result });
const of = (...list: SlotMatch[]) => new Map(list.map((x) => [x.id, x]));

describe('who can still come to an open place', () => {
  const q1 = m('q1', { a: 'w', b: 'x' });
  const q2 = m('q2', { a: 'y', b: 'z' });
  const s1 = m('s1', { feeders: { a: from('q1'), b: from('q2') } });
  const down = m('l1', { feeders: { a: from('s1', 'loser'), b: null } });

  it('is both teams of the match before it, or everybody before that one', () => {
    const byId = of(q1, q2, s1, down);
    expect(slotCandidates(byId, s1, 'a')).toEqual(['w', 'x']);
    expect(slotCandidates(byId, down, 'a')).toEqual(['w', 'x', 'y', 'z']);
    expect([isOpenSlot(s1, 'a'), isOpenSlot(q1, 'a'), isOpenSlot(down, 'b')]).toEqual([true, false, false]);
  });

  it('is the winner or the loser alone once that match is over', () => {
    const over = { ...s1, a: 'x', b: 'y', winnerId: 'y', status: 'done' };
    expect(slotCandidates(of(over, down), down, 'a')).toEqual(['x']);
    expect(slotCandidates(of(over), m('f', { feeders: { a: from('s1'), b: null } }), 'a')).toEqual(['y']);
  });

  it('is nobody, ever, where the loser of a free pass would come; the places after it keep who can come', () => {
    const bye = m('q1', { a: 'w', status: 'bye', winnerId: 'w' });
    const l1 = m('l1', { feeders: { a: from('q1', 'loser'), b: from('q2', 'loser') } });
    const l2 = m('l2', { feeders: { a: from('l1'), b: from('l1', 'loser') } });
    const byId = of(bye, q2, s1, l1, l2);
    expect([slotCandidates(byId, l1, 'a'), isClosedSlot(byId, l1, 'a')]).toEqual([[], true]);
    expect([slotCandidates(byId, l1, 'b'), isClosedSlot(byId, l1, 'b')]).toEqual([['y', 'z'], false]);
    // Whoever loses in q2 is alone in l1: they go on, and l1 has no loser either.
    expect(slotCandidates(byId, l2, 'a')).toEqual(['y', 'z']);
    expect([slotCandidates(byId, l2, 'b'), isClosedSlot(byId, l2, 'b')]).toEqual([[], true]);
    // The free pass itself is won by its one team, before the stored winner too.
    expect(slotCandidates(byId, s1, 'a')).toEqual(['w']);
    expect(slotCandidates(of({ ...bye, winnerId: null }, q2, s1), s1, 'a')).toEqual(['w']);
    // Two free passes: nobody comes to either side, nor out of that match.
    const both = of(bye, { ...bye, id: 'q2', a: 'y', winnerId: 'y' }, l1, l2);
    expect([isClosedSlot(both, l1, 'b'), slotCandidates(both, l2, 'a')]).toEqual([true, []]);
    expect(isClosedSlot(of(q1, q2, s1), s1, 'a')).toBe(false);
  });

  it('is nobody known while a place before it waits for somebody outside the bracket', () => {
    expect(slotCandidates(of(m('q1', { a: 'w' }), q2, s1), s1, 'a')).toBeNull();
    expect(slotCandidates(of(s1), s1, 'a')).toBeNull();
    expect(slotCandidates(of(q1), q1, 'a')).toBeNull();
  });
});
