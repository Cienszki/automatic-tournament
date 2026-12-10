import { describe, expect, it } from 'vitest';
import type { Place } from '../../_shared/places';
import { allocate, needOf, SPINE } from './layout';
import { close, decode, encode, open, type Trail } from './trail';

const teams: Place = { kind: 'teams' };
const psy: Place = { kind: 'team', id: 'psy' };
const sex: Place = { kind: 'team', id: 'sex' };
const doge: Place = { kind: 'player', team: 'psy', id: 'doge' };
const all = () => true;
const trail = (...places: Place[]): Trail => ({ places, pins: places.map(() => false) });
const moved = (o: ReturnType<typeof open>) => { if (o.kind !== 'move') throw new Error('no move'); return o.trail; };

describe('the trail in the address', () => {
  it('needs no parameter for a place opened from its parents', () => {
    expect(encode(trail(teams, psy, doge))).toBeNull();
    expect(decode(null, doge, all).places).toEqual([teams, psy, doge]);
  });
  it('keeps another way in, and pins', () => {
    const t: Trail = { places: [{ kind: 'tables' }, psy, sex], pins: [false, true, false] };
    const param = encode(t);
    expect(param).toBe('tables_*teams.psy_teams.sex');
    expect(decode(param, sex, all)).toEqual(t);
  });
  it('drops what does not exist and what comes after the place itself', () => {
    expect(decode('teams_teams.nope_teams.psy_teams.sex', psy, (p) => !(p.kind === 'team' && p.id === 'nope')).places).toEqual([teams, psy]);
  });
});

describe('opening', () => {
  it('replaces what stood right of the column', () => {
    expect(moved(open(trail(teams, psy, doge), 0, sex)).places).toEqual([teams, sex]);
  });
  it('keeps everything with Shift, so two teams stand side by side', () => {
    expect(moved(open(trail(teams, psy), 0, sex, true)).places).toEqual([teams, psy, sex]);
  });
  it('keeps a pinned column', () => {
    const t: Trail = { places: [teams, psy, doge], pins: [false, true, false] };
    expect(moved(open(t, 0, sex)).places).toEqual([teams, psy, sex]);
  });
  it('only brings a column into view when it is already open on the left', () => {
    expect(open(trail(teams, psy, doge), 2, psy)).toEqual({ kind: 'focus', index: 1 });
  });
  it('changes a view of the same column in place', () => {
    expect(moved(open(trail({ kind: 'schedule', unit: 'r1' }, { kind: 'match', id: 'm' }), 0, { kind: 'schedule', unit: 'r2' })).places).toEqual([{ kind: 'schedule', unit: 'r2' }]);
  });
  it('starts again from the sections', () => {
    expect(moved(open(trail(teams, psy), -1, { kind: 'stats-page', id: 'rekordy' })).places).toEqual([{ kind: 'stats' }, { kind: 'stats-page', id: 'rekordy' }]);
  });
  it('never holds more than six columns', () => {
    let t = trail(teams);
    for (let i = 0; i < 9; i++) t = moved(open(t, t.places.length - 1, { kind: 'team', id: `t${i}` }, true));
    expect(t.places).toHaveLength(6);
    expect(close(t, 5).places).toHaveLength(5);
  });
});

describe('widths', () => {
  it('gives a laptop two readable columns and folds the rest', () => {
    const slots = allocate(1280 - 236, [needOf(teams), needOf(psy), needOf(doge)], null);
    expect(slots[0].spine).toBe(true);
    expect(slots[0].w).toBe(SPINE);
    expect(slots[1].w).toBeGreaterThanOrEqual(480);
    expect(slots[2].w).toBeGreaterThanOrEqual(460);
    expect(slots.reduce((s, x) => s + x.w, 0)).toBe(1280 - 236);
  });
  it('shows a whole trail on a wide screen and an unfolded column first', () => {
    expect(allocate(2560 - 236, [needOf(teams), needOf(psy), needOf(doge)], null).every((s) => !s.spine)).toBe(true);
    const slots = allocate(1044, [needOf(teams), needOf(psy), needOf(doge)], 0);
    expect(slots[0].spine).toBe(false);
    expect(slots[1].spine).toBe(true);
  });
  it('shares the room equally between two compared teams', () => {
    const [, a, b] = allocate(1684, [needOf(teams), needOf(psy), needOf(sex)], null, true);
    expect(Math.abs(a.w - b.w)).toBeLessThanOrEqual(1);
  });
});
