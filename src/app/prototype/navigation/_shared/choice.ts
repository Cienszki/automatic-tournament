// The picker's choice in the query string: ?v=3&t=wiosenna&s=matchday&u=captain&on=pickem,fantasy
// and, for the designs that have them, &side=2 (a variant of the side navigation) and &flow=1
// (the places one under another).

import { FEATURES, STATES, TOURNAMENTS, USERS, type Choice, type FeatureKey } from './types';

const one = <T extends string>(list: readonly T[], value: string | null | undefined, fallback: T): T => list.find((x) => x === value) ?? fallback;

/** The highest design number. */
export const LAST_DESIGN = 10;

export function choiceOf(q: URLSearchParams): Choice {
  const v = Number(q.get('v'));
  const side = Number(q.get('side'));
  return {
    v: Number.isInteger(v) && v >= 0 && v <= LAST_DESIGN && q.get('v') !== null ? v : -1,
    t: one(TOURNAMENTS, q.get('t'), 'pdl-s2'),
    s: one(STATES, q.get('s'), 'season'),
    u: one(USERS, q.get('u'), 'guest'),
    on: (q.get('on') ?? '').split(',').filter((x): x is FeatureKey => FEATURES.includes(x as FeatureKey)),
    side: Number.isInteger(side) && side > 0 ? side : 0,
    flow: q.get('flow') === '1',
  };
}

/** Defaults are written too: an address says what it shows. A design's own options only when chosen. */
export function queryOf(c: Choice): URLSearchParams {
  const q = new URLSearchParams({ v: String(c.v), t: c.t, s: c.s, u: c.u });
  if (c.on.length) q.set('on', c.on.join(','));
  if (c.side > 0) q.set('side', String(c.side));
  if (c.flow) q.set('flow', '1');
  return q;
}
