// Who casts which match (WP-85), as the live site keeps it (src/server/casters/casters.ts,
// src/lib/casters.ts): every match carries its casters, one of them leads (their stream is the
// match's stream) and the others are co-casters. `take` makes the caster the lead when the match has
// none and a co-caster otherwise; `drop` leaves (the earliest co-caster then leads); `{ main }` hands
// the lead over. Pure: the screen keeps the visitor's changes in the browser.

export interface Caster { id: string; name: string; avatar: string | null; stream: string | null; main: boolean }
export type CastAction = 'take' | 'drop' | { main: string };

/** Exactly one lead while anybody casts: the asked one, else the current lead, else the earliest. */
export function withMain(list: readonly Caster[], main?: string): Caster[] {
  const lead = (main && list.find((c) => c.id === main)) || list.find((c) => c.main) || list[0];
  return list.map((c) => ({ ...c, main: c === lead }));
}

export const mainCaster = (list: readonly Caster[]): Caster | null => list.find((c) => c.main) ?? null;
export const coCasters = (list: readonly Caster[]): Caster[] => list.filter((c) => !c.main);

/** The match's casters after `me` acts; unchanged when the action makes no sense (only the lead hands over). */
export function applyCast(list: readonly Caster[], me: Omit<Caster, 'main'>, action: CastAction): Caster[] {
  const cur = withMain(list);
  if (action === 'take') return cur.some((c) => c.id === me.id) ? cur : [...cur, { ...me, main: !mainCaster(cur) }];
  if (action === 'drop') return withMain(cur.filter((c) => c.id !== me.id));
  if (mainCaster(cur)?.id !== me.id || !cur.some((c) => c.id === action.main)) return cur;
  return withMain(cur, action.main);
}

/** A stable number for an id, to spread the fixture's casters over the matches. */
export function hashOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * FIXTURE: who already casts a match before the visitor does anything. `others` are the tournament's
 * other casters; the visitor leads some matches and co-casts some, by a rule on the match's id, so a
 * match keeps its casters whatever the moment.
 */
export function seedCasters(matchId: string, me: Omit<Caster, 'main'>, others: readonly Omit<Caster, 'main'>[]): Caster[] {
  const [a, b] = others;
  switch (hashOf(matchId) % 6) {
    case 2: return a ? withMain([{ ...a, main: true }]) : [];
    case 3: return b ? withMain([{ ...b, main: true }, ...(a ? [{ ...a, main: false }] : [])]) : [];
    case 4: return withMain([{ ...me, main: true }]);
    case 5: return a ? withMain([{ ...a, main: true }, { ...me, main: false }]) : [];
    default: return [];
  }
}
