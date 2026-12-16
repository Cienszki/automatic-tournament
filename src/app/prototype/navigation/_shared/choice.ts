// The picker's choice in the query string: ?v=3&t=wiosenna&s=matchday&u=captain&on=pickem,fantasy

import { FEATURES, STATES, TOURNAMENTS, USERS, type Choice, type FeatureKey } from './types';

const one = <T extends string>(list: readonly T[], value: string | null | undefined, fallback: T): T => list.find((x) => x === value) ?? fallback;

export function choiceOf(q: URLSearchParams): Choice {
  const v = Number(q.get('v'));
  return {
    v: Number.isInteger(v) && v >= 0 && v <= 9 && q.get('v') !== null ? v : -1,
    t: one(TOURNAMENTS, q.get('t'), 'pdl-s2'),
    s: one(STATES, q.get('s'), 'season'),
    u: one(USERS, q.get('u'), 'guest'),
    on: (q.get('on') ?? '').split(',').filter((x): x is FeatureKey => FEATURES.includes(x as FeatureKey)),
  };
}

/** Defaults are written too: an address says what it shows. */
export function queryOf(c: Choice): URLSearchParams {
  const q = new URLSearchParams({ v: String(c.v), t: c.t, s: c.s, u: c.u });
  if (c.on.length) q.set('on', c.on.join(','));
  return q;
}
