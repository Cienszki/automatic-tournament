// The geometry of Drużyny's "Pasy" (TeamStripes.tsx): one slanted stripe per team, the chosen one wide
// enough to hold the team's header. Pure, so the rules can be tested: every stripe is whole (its
// slanted corners stay inside the band), the chosen team's words line up with the page's columns,
// and crests and names are as large as the stripes allow.

/** The stripes lean this far from upright. */
export const SKEW_DEG = 16;
export const BAND_H = 320;
export const GAP = 3;
/** A crest's slanted space: this many times taller than wide, so that a square photo fills it exactly. */
export const CREST_SHAPE = 1 / (1 - Math.tan((SKEW_DEG * Math.PI) / 180));
/** The page's widest content (teams.css `--site-max`): wider than other pages, whose columns are text. */
const SITE_MAX = 2200;

export interface PasyLayout {
  /** The band's padding at each end: a slanted corner reaches this far past its stripe's box. */
  pad: number;
  /** Half the horizontal lean of a stripe over the band's height. */
  lean: number;
  /** The chosen stripe's width and the others'. */
  wide: number;
  narrow: number;
  /** The left edge of stripe `k`'s box. */
  x: (k: number) => number;
  /** Where the chosen team's words start, from the chosen stripe's left edge (the page's gutter, or a safe margin). */
  inset: number;
  crest: number;
  /** How tall the crest's space at the stripe's foot is; the chosen stripe's crest has the same shape at the band's full height. */
  foot: number;
  /** The width of the chosen team's crest space. */
  tile: number;
  font: number;
  /** How long a name may run along a stripe, above its crest. */
  nameRoom: number;
}

/** The page's gutter at this width (shared.css: 1.5rem from 640 px, 3rem from 1280 px; centred past `SITE_MAX`). */
export function gutterLeft(width: number): number {
  const g = width >= 1280 ? 48 : width >= 640 ? 24 : 16;
  return Math.max(g, (width - SITE_MAX) / 2 + g);
}

export function pasyLayout(width: number, n: number, chosen: number, height = BAND_H): PasyLayout {
  const lean = Math.tan((SKEW_DEG * Math.PI) / 180) * (height / 2);
  const pad = Math.ceil(lean) + 2;
  const room = Math.max(0, width - 2 * pad);
  const others = Math.max(0, n - 1);
  // About half the band for the chosen team; less when many teams need room for a readable crest.
  const byCrests = room - others * (34 + GAP);
  const low = Math.min(640, width * 0.6);
  const wide = others === 0 ? room : Math.min(1300, Math.max(low, Math.min(width * 0.52, byCrests)));
  const narrow = others === 0 ? 0 : Math.max(0, (room - wide - others * GAP) / others);
  const x = (k: number) => pad + k * (narrow + GAP) + (k > chosen ? wide - narrow : 0);
  const inset = Math.max(40, gutterLeft(width) - x(chosen));
  const crest = Math.round(Math.max(18, Math.min(56, narrow - 8)));
  const font = narrow >= 40 ? 13.5 : narrow >= 26 ? 12 : 11;
  const tile = Math.round(Math.min(height / CREST_SHAPE, wide * 0.34));
  const foot = Math.round(Math.min(height * 0.34, narrow * CREST_SHAPE));
  const nameRoom = Math.max(0, (height - foot - 26) / Math.cos((SKEW_DEG * Math.PI) / 180));
  return { pad, lean, wide, narrow, x, inset, crest, foot, tile, font, nameRoom };
}

/** How far each stripe's box moved when the chosen stripe changed (for the stripes' slide). */
export function shiftOf(layout: Pick<PasyLayout, 'wide' | 'narrow'>, k: number, from: number, to: number): number {
  const d = layout.wide - layout.narrow;
  return (k > from ? d : 0) - (k > to ? d : 0);
}

/** A short form for a stripe too thin for the name: the tag, else the initials. */
export function shortName(name: string, tag: string | null): string {
  if (tag) return tag;
  const words = name.split(/\s+/).filter(Boolean);
  return words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 4) : name.slice(0, 4);
}
