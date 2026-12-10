// Kolumny: the row of columns is the address. The path names the deepest column; `trail=` names the
// ones to its left when they are not simply its parents, and which of them are pinned. Pure.

import { parsePath, pathOf, samePlace, type Place } from '../../_shared/places';

export interface Trail {
  places: Place[];
  /** A pinned column stays when a column to its left opens something else. */
  pins: boolean[];
}

/** Places that are views of one column: choosing another one changes the column in place. */
export function familyOf(p: Place): string {
  switch (p.kind) {
    case 'tables': case 'bracket': case 'swiss': case 'lan': return 'tables';
    case 'stats': case 'stats-advanced': return 'stats';
    case 'account': case 'signin': return 'account';
    case 'schedule': return 'schedule';
    case 'rules': return 'rules';
    case 'prep': return 'prep';
    default: return pathOf(p);
  }
}

/** The columns a place opens with when nobody says where it came from. */
export function chainOf(p: Place, unitOfMatch?: (id: string) => string | null): Place[] {
  switch (p.kind) {
    case 'group': return [{ kind: 'tables' }, p];
    case 'match': { const unit = unitOfMatch?.(p.id); return [unit ? { kind: 'schedule', unit } : { kind: 'schedule' }, p]; }
    case 'team': return [{ kind: 'teams' }, p];
    case 'player': return [{ kind: 'teams' }, { kind: 'team', id: p.team }, p];
    case 'stats-page': return [{ kind: 'stats' }, p];
    case 'card-game': return [{ kind: 'cards' }, p];
    default: return [p];
  }
}

const SEP = '_';
const token = (p: Place) => (p.kind === 'start' ? 'start' : pathOf(p).slice(1).replace(/\//g, '.'));
const fromToken = (s: string): Place => (s === 'start' ? { kind: 'start' } : parsePath(`/${s.replace(/\./g, '/')}`));

/** The trail as the address keeps it: null when the default chain says it all. */
export function encode(trail: Trail, unitOfMatch?: (id: string) => string | null): string | null {
  const { places, pins } = trail;
  const last = places[places.length - 1];
  const chain = chainOf(last, unitOfMatch);
  const plain = !pins.some(Boolean) && chain.length === places.length && chain.every((p, i) => samePlace(p, places[i]));
  if (plain) return null;
  // With a pin anywhere the last column is written too, so its pin is kept.
  const list = pins.some(Boolean) ? places : places.slice(0, -1);
  return list.map((p, i) => `${pins[i] ? '*' : ''}${token(p)}`).join(SEP) || 'start';
}

export function decode(param: string | null, here: Place, valid: (p: Place) => boolean, unitOfMatch?: (id: string) => string | null): Trail {
  if (here.kind === 'start') return { places: [here], pins: [false] };
  if (!param) { const places = chainOf(here, unitOfMatch).filter((p, i, all) => i === all.length - 1 || valid(p)); return { places, pins: places.map(() => false) }; }
  const places: Place[] = [];
  const pins: boolean[] = [];
  for (const raw of param.split(SEP)) {
    const pin = raw.startsWith('*');
    const p = fromToken(pin ? raw.slice(1) : raw);
    if (p.kind === 'unknown' || !valid(p) || places.some((x) => samePlace(x, p))) continue;
    if (p.kind === 'start' && places.length) continue;
    places.push(p);
    pins.push(pin);
  }
  const at = places.findIndex((p) => samePlace(p, here));
  if (at >= 0) { places.splice(at + 1); pins.splice(at + 1); } else { places.push(here); pins.push(false); }
  // Start is only ever the first column.
  return { places, pins };
}

export const MAX_COLUMNS = 6;

export type Opened = { kind: 'move'; trail: Trail } | { kind: 'focus'; index: number };

/**
 * What happens when column `from` (-1: the sections) opens `to`. Everything to the right of `from`
 * goes, except pinned columns, or every column when `keep` (Shift). A place already open to the left
 * is only brought into view.
 */
export function open(trail: Trail, from: number, to: Place, keep = false, unitOfMatch?: (id: string) => string | null): Opened {
  const { places, pins } = trail;
  const at = places.findIndex((p) => samePlace(p, to));
  if (at >= 0 && at <= from) return { kind: 'focus', index: at };
  if (to.kind === 'start') return { kind: 'move', trail: { places: [to], pins: [false] } };
  if (from < 0) {
    if (keep && places[0]?.kind !== 'start') return cap({ places: [...places, to], pins: [...pins, false] });
    const chain = chainOf(to, unitOfMatch);
    return { kind: 'move', trail: { places: chain, pins: chain.map(() => false) } };
  }
  if (at > from && !keep) return { kind: 'move', trail: { places: places.slice(0, at + 1), pins: pins.slice(0, at + 1) } };
  const same = familyOf(to) === familyOf(places[from]);
  const head = same ? from : from + 1;
  const kept = places.map((p, i) => ({ p, pin: pins[i], i })).filter(({ i, pin }) => i >= head && (keep || pin) && !(same && i === from));
  return cap({ places: [...places.slice(0, head), ...kept.map((x) => x.p), to], pins: [...pins.slice(0, head), ...kept.map((x) => x.pin), false] });
}

function cap(trail: Trail): Opened {
  const places = [...trail.places];
  const pins = [...trail.pins];
  while (places.length > MAX_COLUMNS) {
    const i = pins.findIndex((pin, n) => !pin && n < places.length - 1);
    const drop = i < 0 ? 0 : i;
    places.splice(drop, 1);
    pins.splice(drop, 1);
  }
  return { kind: 'move', trail: { places, pins } };
}

/** The trail without column `index`. */
export function close(trail: Trail, index: number): Trail {
  const places = trail.places.filter((_, i) => i !== index);
  const pins = trail.pins.filter((_, i) => i !== index);
  return places.length ? { places, pins } : { places: [{ kind: 'start' }], pins: [false] };
}

export function togglePin(trail: Trail, index: number): Trail {
  return { places: trail.places, pins: trail.pins.map((p, i) => (i === index ? !p : p)) };
}
