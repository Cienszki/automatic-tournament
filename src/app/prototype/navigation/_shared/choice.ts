// The picker's choice in the query string: ?v=10&t=wiosenna&s=matchday&u=captain&on=pickem,fantasy
// and &flow=1 (the places one under another). Only v10 is left (WP-79), so `v` is always written as
// 10 and never read; parameters of the removed variants (&side, &teams, &sched, &moment) are ignored.

import { FEATURES, STATES, TOURNAMENTS, USERS, type Choice, type FeatureKey } from './types';

const one =<T extends string>(list: readonly T[], value: string | null | undefined, fallback: T): T => list.find((x) => x === value) ?? fallback;

/** The design the prototype draws, written into every address. */
export const DESIGN = 10;

export function choiceOf(q: URLSearchParams): Choice {
  return {
    t: one(TOURNAMENTS, q.get('t'), 'pdl-s2'),
    s: one(STATES, q.get('s'), 'season'),
    u: one(USERS, q.get('u'), 'guest'),
    on: (q.get('on') ?? '').split(',').filter((x): x is FeatureKey => FEATURES.includes(x as FeatureKey)),
    flow: q.get('flow') === '1',
  };
}

/** Defaults are written too: an address says what it shows. The pages one under another only when chosen. */
export function queryOf(c: Choice): URLSearchParams {
  const q = new URLSearchParams({ v: String(DESIGN), t: c.t, s: c.s, u: c.u });
  if (c.on.length) q.set('on', c.on.join(','));
  if (c.flow) q.set('flow', '1');
  return q;
}
