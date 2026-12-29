// The geometry of Drużyny's band ("Pasy"): one slanted stripe per team, the chosen one wide enough for
// the team's header. The sizes are written as CSS lengths of the band's own width (`100cqw`), so the
// server's first HTML already has every stripe in its place and nothing is measured or moved when the
// script arrives. Pure, so the rules can be tested: every stripe is whole (its slanted corners stay
// inside the band) and no crest is narrower than the smallest one still readable.

import { SLANT, SLANT_DEG } from './crest';

export const BAND_H = 320;
const GAP = 3;
/** A crest's slanted space: this many times taller than wide, so that a square photo fills it exactly. */
export const CREST_SHAPE = 1 / (1 - SLANT);
/** Half the horizontal lean of a stripe over the band's height, and the band's padding that keeps it inside. */
export const LEAN = SLANT * (BAND_H / 2);
export const PAD = Math.ceil(LEAN) + 2;
/** The narrowest stripe: under this a crest says nothing (owner: never under 26 px). */
export const LEAST_STRIPE = 26;
/** The narrowest chosen stripe that still holds a crest and the team's words. */
const LEAST_CHOSEN = 460;
/** The rail and the window's scrollbar beside the band, at most. */
const BESIDE_BAND = 72 + 17;

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
/** 1px or more when `a` is larger than `b`, else 0px: what CSS has instead of an `if` between two lengths. */
const over = (a: string, b: string, then: string) => `clamp(0px, (${a} - ${b}) * 9999, ${then})`;

export interface StripeSizes {
  /** The chosen stripe's width and the others'. */
  wide: string;
  narrow: string;
  /** The chosen team's crest space is this wide and the band's full height; the others' `foot` tall. */
  tile: string;
  foot: string;
  /** A stripe's name: its size, and how long it may run above the crest. */
  font: string;
  room: string;
}

/** The sizes for `n` teams. */
export function stripeSizes(n: number): StripeSizes {
  const others = Math.max(0, n - 1);
  const room = `(100cqw - ${2 * PAD}px)`;
  if (others === 0) return { wide: `calc(${room})`, narrow: '0px', tile: tileOf(room), foot: '0px', font: '12px', room: '0px' };
  // About half the band for the chosen team; less when many teams need room for a readable crest.
  const half = `max(min(640px, 60cqw), min(52cqw, ${room} - ${px(others * (34 + GAP))}))`;
  const wide = `min(1300px, ${half}, max(${LEAST_CHOSEN}px, ${room} - ${px(others * (LEAST_STRIPE + GAP))}))`;
  const narrow = `((${room} - ${wide} - ${px(others * GAP)}) / ${others})`;
  const foot = `min(${px(BAND_H * 0.34)}, ${narrow} * ${CREST_SHAPE.toFixed(4)})`;
  return {
    wide, narrow: `calc(${narrow})`, tile: tileOf(wide), foot,
    font: `max(12px, ${over(narrow, '39.5px', '13.5px')})`,
    room: `calc((${BAND_H - 26}px - ${foot}) / ${Math.cos((SLANT_DEG * Math.PI) / 180).toFixed(4)})`,
  };
}

const tileOf = (wide: string) => `min(${px(BAND_H / CREST_SHAPE)}, ${wide} * 0.34)`;

/** From this window width the stripes have room; under it (and always on a phone) they are a row to swipe. */
export function stripesFrom(n: number): number {
  return Math.max(1024, 2 * PAD + LEAST_CHOSEN + Math.max(0, n - 1) * (LEAST_STRIPE + GAP) + BESIDE_BAND);
}

/** A short form for a stripe too thin for the name: the tag, else the initials. */
export function shortName(name: string, tag: string | null): string {
  if (tag) return tag;
  const words = name.split(/\s+/).filter(Boolean);
  return words.length > 1 ? words.map((w) => [...w][0]).join('').slice(0, 4) : [...name].slice(0, 4).join('');
}

/** The letters that stand for a missing logo, from the short form. */
export const lettersOf = (short: string): string => [...short].slice(0, 3).join('').toUpperCase();

/** How far each stripe moved when the chosen one changed from `from` to `to` (for the slide). */
export function shiftOf(widths: { wide: number; narrow: number }, k: number, from: number, to: number): number {
  const d = widths.wide - widths.narrow;
  return (k > from ? d : 0) - (k > to ? d : 0);
}
