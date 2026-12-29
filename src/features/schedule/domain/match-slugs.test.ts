import { describe, expect, it } from 'vitest';
import { matchPlace } from './match-place';
import { matchSlugs, type SluggedMatch, type SlugContext } from './match-slugs';

const CONTEXT: SlugContext = {
  stages: [{ id: 'groups', position: 1, kind: 'round_robin' }, { id: 'cup', position: 2, kind: 'bracket' }],
  teams: [{ id: 't1', name: 'Żubry' }, { id: 't2', name: 'Puck it!' }, { id: 't3', name: '🔥🔥' }, { id: 't4', name: 'Łosie' }],
};
const group = (id: string, teamAId: string | null, teamBId: string | null, o: Partial<SluggedMatch> = {}): SluggedMatch => ({ id, stageId: 'groups', round: 1, teamAId, teamBId, ...o });
const cup = (id: string, round: number, next: string | null, o: Partial<SluggedMatch> = {}): SluggedMatch => ({
  id, stageId: 'cup', round, bracketSide: next ? 'upper' : 'final', bracketPosition: 1, nextWinnerMatchId: next, ...o,
});
const slugs = (matches: SluggedMatch[], context: Partial<SlugContext> = {}) => {
  const out = matchSlugs(matches, { ...CONTEXT, ...context });
  return matches.map((m) => out.get(m.id));
};

describe('match addresses', () => {
  it('says the two teams, and numbers a second meeting', () => {
    expect(slugs([
      group('late', 't1', 't2', { round: 2 }), group('b', 't1', 't2'), group('c', 't1', 't3'),
      group('replay', 't1', 't3', { replacesMatchId: 'c', id: 'a' }),
    ])).toEqual(['zubry-vs-puck-it-2', 'zubry-vs-puck-it', 'zubry-vs-t3', 'zubry-vs-t3-2']);
  });

  it('names a bracket slot by its round, also once its teams are in', () => {
    const bracket = [cup('s1', 1, 'f', { teamAId: 't1', teamBId: 't2' }), cup('s2', 1, 'f', { bracketPosition: 2 }), cup('f', 2, null, { teamAId: 't1', teamBId: 't4' })];
    expect(slugs([group('g', 't1', 't2'), ...bracket])).toEqual(['zubry-vs-puck-it', 'zubry-vs-puck-it-2', 'semifinal-2', 'final']);
  });

  it('names free rounds, and pairs nobody knows yet by their round', () => {
    expect(slugs([group('a', 't4', null, { status: 'bye' }), group('b', null, null, { round: 3 }), group('c', 't1', null, { round: 3 })]))
      .toEqual(['losie-bye', 'round-3', 'round-3-2']);
  });

  it('keeps the addresses matches already have, whatever happened to them since', () => {
    const existing = new Map([['b', 'final'], ['z', 'zubry-vs-puck-it']]);
    expect(slugs([group('a', 't1', 't2'), group('b', 't1', 't4')], { existing })).toEqual(['zubry-vs-puck-it-2', 'final']);
  });

  it('links to the slug, or to the id of a match without one', () => {
    expect(matchPlace({ id: 'x', slug: 'a-vs-b' })).toEqual({ kind: 'match', id: 'a-vs-b' });
    expect(matchPlace({ id: 'x', slug: null })).toEqual({ kind: 'match', id: 'x' });
  });
});
