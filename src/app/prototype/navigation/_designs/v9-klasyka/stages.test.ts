import { describe, expect, it } from 'vitest';
import { seasonAt } from '../../_shared/season/season';
import { aBundle, day } from '../../_shared/season/testing';
import { buildWorld } from '../../_shared/season/world';
import { MY_TEAM, shownWords, wordOf } from './model';
import { nowOf, placingsOf, stepsOf } from './stages';

// Two groups of two (days 0 to 8), then a final on day 20.
const world = buildWorld(aBundle());
const at = (n: number, hours = 0) => seasonAt(world, day(n, hours), { state: 'season' });

describe('Etap turnieju', () => {
  it('lists the stages in order, the final as its own', () => {
    expect(stepsOf(at(2)).map((s) => [s.kind, s.state])).toEqual([
      ['registration', 'done'], ['draw', 'done'], ['stage', 'now'], ['final', 'next'],
    ]);
  });
  it('marks registration while it is open, and nothing after the final', () => {
    expect(stepsOf(at(-15)).find((s) => s.state === 'now')?.kind).toBe('registration');
    expect(stepsOf(at(21)).every((s) => s.state === 'done')).toBe(true);
  });
  it('marks the final when it is the next match', () => {
    expect(stepsOf(at(10)).find((s) => s.state === 'now')?.kind).toBe('final');
  });
  it('shows each group’s leaders during the groups, and the placings after the final', () => {
    const groups = nowOf(at(2));
    expect(groups?.kind).toBe('groups');
    if (groups?.kind === 'groups') expect(groups.groups.map((g) => g.rows[0].team.id)).toEqual(['red', 'green']);
    expect(nowOf(at(-15))).toBeNull();
    expect(placingsOf(at(21)).map((p) => [p.place, p.team.id])).toEqual([[1, 'red'], [2, 'green']]);
  });
  it('shows the playoffs’ current round once only the bracket is left', () => {
    const now = nowOf(at(10));
    expect(now?.kind).toBe('playoffs');
    if (now?.kind === 'playoffs') expect(now.pairs.map((m) => m.id)).toEqual(['final']);
  });
});

describe('the words', () => {
  it('has Start only without a logo, the card game when it is on, Moja drużyna for a member', () => {
    expect(shownWords(at(2), { logo: true, team: false })).toEqual(['schedule', 'tables', 'teams', 'stats', 'cards']);
    expect(shownWords(at(2), { logo: false, team: true })).toEqual(['start', 'schedule', 'tables', 'teams', 'stats', 'cards', 'myteam']);
  });
  it('puts the card game and the team’s own pages under their words', () => {
    expect(wordOf({ kind: 'card-game' })).toBe('cards');
    expect(wordOf(MY_TEAM)).toBe('myteam');
    expect(wordOf({ kind: 'account', tab: 'availability' })).toBe('myteam');
    expect(wordOf({ kind: 'account', tab: 'profile' })).toBeNull();
  });
});
