import { describe, expect, it } from 'vitest';
import { recentForm, type FormMatch } from './recent-form';

let n = 0;
const match = (day: number, scoreA: number | null, scoreB: number | null, o: Partial<FormMatch> = {}): FormMatch => ({
  id: `m${n++}`, teamAId: 'a', teamBId: 'b', scoreA, scoreB, status: 'completed', kind: 'regular', round: 1, replacesMatchId: null,
  scheduledAt: `2026-11-${String(day).padStart(2, '0')}T18:00:00.000Z`, completedAt: null, ...o,
});

describe('recentForm', () => {
  it('lists each team’s results, the newest first', () => {
    const form = recentForm([match(1, 2, 0), match(3, 0, 2), match(2, 1, 1)]);
    expect(form.get('a')).toEqual(['L', 'D', 'W']);
    expect(form.get('b')).toEqual(['W', 'D', 'L']);
  });

  it('keeps the latest five', () => {
    const form = recentForm([match(1, 0, 2), ...[2, 3, 4, 5, 6].map((day) => match(day, 2, 0))]);
    expect(form.get('a')).toEqual(['W', 'W', 'W', 'W', 'W']);
  });

  it('leaves out matches that do not count: unplayed, void, byes, tiebreaks, showmatches, replayed originals', () => {
    const replayed = match(6, 0, 2);
    const form = recentForm([
      match(1, null, null, { status: 'scheduled' }), match(2, 0, 2, { status: 'void' }), match(3, 2, 0, { status: 'bye', teamBId: null }),
      match(4, 0, 2, { kind: 'tiebreak' }), match(5, 0, 2, { kind: 'showmatch' }),
      replayed, match(7, 2, 1, { kind: 'rematch', replacesMatchId: replayed.id }),
    ]);
    expect(form.get('a')).toEqual(['W']);
  });

  it('counts a forfeited series', () => {
    expect(recentForm([match(1, 0, 2)]).get('a')).toEqual(['L']);
  });

  it('orders results by when they were entered, and by the match’s date without that', () => {
    const form = recentForm([match(5, 2, 0), match(1, 0, 2, { completedAt: '2026-11-09T10:00:00.000Z' }), match(8, 1, 1)]);
    expect(form.get('a')).toEqual(['L', 'D', 'W']);
  });
});
