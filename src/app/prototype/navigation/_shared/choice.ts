// The picker's choice in the query string: ?v=10&t=wiosenna&s=matchday&u=captain&on=pickem,fantasy
// and &fx=glebia (how a page change moves, written only when it is not the default). Only v10 is left
// (WP-79), so `v` is always written as 10 and never read; parameters of the removed variants (&side,
// &teams, &sched, &moment) and of the removed pages one under another (&flow, WP-80) are ignored.
// &phone=N picks a version of the phone's navigation (WP-89); without it the owner's choice, "Arkusz".
// Pick'em and Fantasy are on unless `&on=` says otherwise.

import { FEATURES, PHONE_DEFAULT, PHONES, STATES, TOURNAMENTS, TRANSITIONS, USERS, type Choice, type FeatureKey } from './types';

const one =<T extends string>(list: readonly T[], value: string | null | undefined, fallback: T): T => list.find((x) => x === value) ?? fallback;

/** The design the prototype draws, written into every address. */
export const DESIGN = 10;

export function choiceOf(q: URLSearchParams): Choice {
  return {
    t: one(TOURNAMENTS, q.get('t'), 'pdl-s2'),
    s: one(STATES, q.get('s'), 'season'),
    u: one(USERS, q.get('u'), 'guest'),
    on: (q.get('on') ?? FEATURES.join(',')).split(',').filter((x): x is FeatureKey => FEATURES.includes(x as FeatureKey)),
    fx: one(TRANSITIONS, q.get('fx'), TRANSITIONS[0]),
    phone: phoneOf(q.get('phone')),
  };
}

function phoneOf(value: string | null): number {
  const n = Number(value);
  return value !== null && value !== '' && Number.isInteger(n) && n >= 0 && n <= PHONES ? n : PHONE_DEFAULT;
}

/** Defaults are written too: an address says what it shows. The transition and the phone only when they are not the default. */
export function queryOf(c: Choice): URLSearchParams {
  const q = new URLSearchParams({ v: String(DESIGN), t: c.t, s: c.s, u: c.u });
  if (c.on.length < FEATURES.length) q.set('on', c.on.join(',') || 'none');
  if (c.fx !== TRANSITIONS[0]) q.set('fx', c.fx);
  if (c.phone !== PHONE_DEFAULT) q.set('phone', String(c.phone));
  return q;
}
