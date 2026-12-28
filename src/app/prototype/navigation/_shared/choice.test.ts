import { describe, expect, it } from 'vitest';
import { choiceOf, queryOf } from './choice';

const of = (q: string) => choiceOf(new URLSearchParams(q));

describe('the picker’s choice in the address', () => {
  it('reads the defaults', () => {
    expect(of('')).toEqual({ t: 'pdl-s2', s: 'season', u: 'guest', on: ['pickem', 'fantasy'], fx: 'mgla', phone: 2 });
  });
  it('falls back to the default of a value it does not know', () => {
    expect(of('t=nope&s=later&u=king&on=pickem,nope')).toMatchObject({ t: 'pdl-s2', s: 'season', u: 'guest', on: ['pickem'] });
  });
  it('writes every default and v=10, so an address says what it shows', () => {
    expect(queryOf(of('')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest');
    expect(queryOf(of('v=10&on=fantasy')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&on=fantasy');
    expect(of('on=none').on).toEqual([]);
    expect(queryOf(of('on=none')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&on=none');
  });
  it('opens v10 whatever design an old address names', () => {
    expect(queryOf(of('v=3&t=letnia')).toString()).toBe('v=10&t=letnia&s=season&u=guest');
  });
  it('ignores the parameters of the removed variants', () => {
    expect(of('v=10&side=12&teams=3&sched=2&moment=4')).toEqual(of('v=10'));
    expect(queryOf(of('v=10&side=12&teams=3&sched=2&moment=4')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest');
  });
  it('ignores an old address that asked for the pages one under another', () => {
    expect(of('flow=1')).toEqual(of(''));
    expect(queryOf(of('v=10&flow=1')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest');
  });
  it('carries the transition only when it is not the default', () => {
    expect(of('fx=glebia').fx).toBe('glebia');
    expect(of('fx=nope').fx).toBe('mgla');
    expect(queryOf(of('v=10&fx=kierunek')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&fx=kierunek');
    expect(queryOf(of('v=10&fx=mgla')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest');
  });
  it('carries the phone’s navigation only when it is a version', () => {
    expect(of('phone=3').phone).toBe(3);
    expect(of('phone=0').phone).toBe(0);
    expect(of('phone=5').phone).toBe(5);
    expect(of('phone=6').phone).toBe(2);
    expect(of('phone=-1').phone).toBe(2);
    expect(of('phone=99').phone).toBe(2);
    expect(of('phone=1.5').phone).toBe(2);
    expect(of('phone=x').phone).toBe(2);
    expect(queryOf(of('v=10&phone=2')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest');
    expect(queryOf(of('v=10&phone=0')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&phone=0');
    expect(queryOf(of('v=10&fx=glebia&phone=4')).toString()).toBe('v=10&t=pdl-s2&s=season&u=guest&fx=glebia&phone=4');
  });
});
