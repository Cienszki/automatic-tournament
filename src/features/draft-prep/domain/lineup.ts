// Who plays for a team in the match being prepared: its five by position, the stand-ins the organizer
// accepted in their places, and what the captain changed by hand. As the live tool decides it. Pure.

import { toSteam64, type PrepRole, type PrepStandin, type PrepTeam } from './context';

export interface Slot {
  key: string; sid32: string; sid64: string; name: string; avatar: string | null; role: PrepRole | null;
  origin: 'roster' | 'bench' | 'approved' | 'pending' | 'manual';
  /** The name of the roster player this one comes in for. */
  replaces?: string;
}

const ROLES: readonly PrepRole[] = ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'];

const slotOf = (p: PrepTeam['players'][number], origin: 'roster' | 'bench', role = p.role): Slot => ({ key: p.sid32, sid32: p.sid32, sid64: p.sid64, name: p.name, avatar: p.avatar, role, origin });

/** One player for each position, then whoever is left, five at most, with the accepted stand-ins in. */
export function firstFive(team: PrepTeam, standins: readonly PrepStandin[]): Slot[] {
  const pool = [...team.players];
  const five: Slot[] = [];
  for (const role of ROLES) {
    const i = pool.findIndex((p) => p.role === role);
    if (i >= 0) five.push(slotOf(pool.splice(i, 1)[0], 'roster', role));
  }
  while (five.length < 5 && pool.length) five.push(slotOf(pool.shift()!, 'roster'));
  for (const s of standins) {
    if (s.status !== 'approved' || s.teamId !== team.id) continue;
    const i = five.findIndex((x) => x.sid64 === s.replaces);
    if (i >= 0) five[i] = { key: s.sid32, sid32: s.sid32, sid64: toSteam64(s.sid32), name: s.name, avatar: null, role: five[i].role, origin: 'approved', replaces: five[i].name };
  }
  return five;
}

/** `changes`: the captain's own, by place in the five. */
export const lineupOf = (team: PrepTeam, standins: readonly PrepStandin[], changes: Readonly<Record<number, Slot>> = {}): Slot[] =>
  firstFive(team, standins).map((slot, i) => changes[i] ?? slot);

/** The roster's players who are not in the line-up. */
export const benchOf = (team: PrepTeam, line: readonly Slot[]): Slot[] =>
  team.players.filter((p) => !line.some((s) => s.sid64 === p.sid64)).map((p) => slotOf(p, 'bench'));

/** Stand-ins reported for the match who still wait for the organizer and are not in the line-up. */
export const waitingOf = (team: PrepTeam, standins: readonly PrepStandin[], line: readonly Slot[]): PrepStandin[] =>
  standins.filter((s) => s.status === 'pending' && s.teamId === team.id && !line.some((x) => x.sid32 === s.sid32));

/** The account a captain typed or pasted: a number, a Steam id or a profile's address; null for a nick or a named Steam address. */
export function accountIn(text: string): string | null {
  const s = text.trim();
  const id = /\/profiles\/(\d{17})/.exec(s)?.[1] ?? (/^\d{17}$/.test(s) ? s : null);
  if (id) return String(BigInt(id) - 76561197960265728n);
  return /(?:opendota|dotabuff|stratz)\.com\/players\/(\d+)/.exec(s)?.[1] ?? (/^\d{4,12}$/.test(s) ? s : null);
}
