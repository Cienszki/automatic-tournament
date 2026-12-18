import { describe, expect, it } from 'vitest';
import { choiceOf, queryOf } from './choice';

const of = (q: string) => choiceOf(new URLSearchParams(q));

describe('the picker’s choice in the address', () => {
  it('reads the defaults, and -1 for no design (the index)', () => {
    expect(of('')).toEqual({ v: -1, t: 'pdl-s2', s: 'season', u: 'guest', on: [], side: 0, flow: false, teams: 0, sched: 0, moment: 0 });
  });
  it('reads every design from 0 to 10, nothing else', () => {
    for (let v = 0; v <= 10; v++) expect(of(`v=${v}`).v).toBe(v);
    expect(of('v=11').v).toBe(-1);
    expect(of('v=2.5').v).toBe(-1);
    expect(of('v=-1').v).toBe(-1);
  });
  it('falls back to the default of a value it does not know', () => {
    expect(of('t=nope&s=later&u=king&on=pickem,nope')).toMatchObject({ t: 'pdl-s2', s: 'season', u: 'guest', on: ['pickem'] });
  });
  it('writes every default, so an address says what it shows', () => {
    expect(queryOf(of('v=3')).toString()).toBe('v=3&t=pdl-s2&s=season&u=guest');
    expect(queryOf(of('v=3&on=fantasy')).toString()).toBe('v=3&t=pdl-s2&s=season&u=guest&on=fantasy');
  });
  it('carries the side navigation and the pages one under another only when chosen', () => {
    expect(of('v=10&side=3')).toMatchObject({ side: 3, flow: false });
    expect(of('side=0').side).toBe(0);
    expect(of('side=x').side).toBe(0);
    expect(of('flow=1').flow).toBe(true);
    expect(queryOf(of('v=10&side=2&flow=1')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&side=2&flow=1');
    expect(queryOf(of('v=9&side=0&flow=0')).toString()).toBe('v=9&t=pdl-s2&s=season&u=guest');
  });
});
