import { describe, expect, it } from 'vitest';
import { model } from '../testing/contest';
import { finalLeaders, statisticLeaders } from './leaders';

const names = (list: { name: string; value: string; first: boolean }[]) => list.map((l) => `${l.name} ${l.value}${l.first ? ' *' : ''}`);

describe('the leaders of a statistic', () => {
  it('are the three best single games', () => {
    const m = model([{ id: 'a', kills: [3, 20] }, { id: 'b', kills: [35] }, { id: 'c', kills: [7] }, { id: 'd', kills: [28] }]);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'kills', by: 'game' }))).toEqual(['b 35 *', 'd 28', 'a 20']);
  });

  it('are averages only of players with four games, of the role asked for', () => {
    const m = model([
      { id: 'few', role: 'Hard Support', score: [40, 40, 40] }, { id: 'soft', role: 'Soft Support', score: [12, 14, 13, 13] },
      { id: 'hard', role: 'Hard Support', score: [10, 10, 11, 10] }, { id: 'mid', role: 'Mid', score: [30, 30, 30, 30] },
    ]);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'score', by: 'average', role: 'support' }))).toEqual(['soft 13.0 *', 'hard 10.3']);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'score', by: 'average', role: 'hard_support' }))).toEqual(['hard 10.3 *']);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'score', by: 'average' }))).toEqual(['mid 30.0 *', 'soft 13.0', 'hard 10.3']);
  });

  it('do not count a game without fantasy points among the four', () => {
    const m = model([{ id: 'a', score: [20, 20, 20, NaN] }]);
    expect(statisticLeaders(m, { kind: 'statistic', metric: 'score', by: 'average' })).toEqual([]);
  });

  it('share a place by name, and all who share the first are shown', () => {
    const m = model(['e', 'd', 'c', 'b', 'a'].map((id) => ({ id, kills: [id === 'e' ? 2 : 9] })));
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'kills', by: 'game' }))).toEqual(['a 9 *', 'b 9 *', 'c 9 *', 'd 9 *']);
  });

  it('go by the fewest deaths on average, and by the most in one game', () => {
    const m = model([{ id: 'careful', deaths: [0, 1, 1, 0] }, { id: 'brave', deaths: [9, 12, 10, 9] }]);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'deaths', by: 'average' }))).toEqual(['careful 0.5 *', 'brave 10.0']);
    expect(names(statisticLeaders(m, { kind: 'statistic', metric: 'deaths', by: 'game' }))).toEqual(['brave 12 *', 'careful 1']);
  });

  it('are nobody while everyone has none', () => {
    expect(statisticLeaders(model([{ id: 'a', kills: [0] }]), { kind: 'statistic', metric: 'kills', by: 'game' })).toEqual([]);
  });
});

it('the MVP of the final has the most fantasy points in the final\'s games together', () => {
  const m = model([{ id: 'one-game', score: [30], matchId: 'f' }, { id: 'steady', score: [12, 12, 12], matchId: 'f' }, { id: 'elsewhere', score: [99], matchId: 'g' }]);
  expect(names(finalLeaders(m, 'f'))).toEqual(['steady 36.0 *', 'one-game 30.0']);
});
