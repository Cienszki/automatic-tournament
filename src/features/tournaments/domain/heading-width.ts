// How wide a piece of a theme's heading text is, so that a page can choose a size at which it fits
// its box before any font file has loaded: no text runs out of its box or breaks inside a word, and
// none is smaller than it must be. The measuring itself is in platform/text (ruler.ts), so that the
// browser can do it too without these tables. Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { lineWidths, widestPiece, type Ruler } from '@/platform/text';
import { faceFor } from './font-files';
import { FONT_WIDTHS } from './font-widths';
import { DEFAULT_FONT, fontFamily, primaryFamily } from './fonts';
import { GEIST_WIDTHS } from './geist-widths';

/** The two heading styles: a page's title (its font class and weight 900) and a name (bold). */
export type HeadingStyle = 'title' | 'name';

const WEIGHT = { title: 900, name: 700 } as const;
/** What a theme without a heading font uses: the families of the two font classes. */
const DEFAULT_FAMILY: Record<HeadingStyle, string> = { title: 'Logik Wide Black', name: 'Logik' };

/** An uploaded or Google font is not measured: taken to be as wide as the widest of the site's own. */
const UNKNOWN_FONT = 1.35;

/** The widths of a theme's heading letters, for the pages that measure in the browser. */
export function headingRuler(theme: Theme, style: HeadingStyle): Ruler {
  const header = theme.fonts.header?.trim();
  const family = header ? primaryFamily(fontFamily(header, theme.fonts.custom)) : DEFAULT_FAMILY[style];
  const face = family ? faceFor(family, WEIGHT[style]) : null;
  const measured = family === 'GeistSans' ? GEIST_WIDTHS[WEIGHT[style]] : face && FONT_WIDTHS[face.file];
  return measured ? { widths: measured, factor: 1 } : { widths: GEIST_WIDTHS[WEIGHT[style]], factor: UNKNOWN_FONT };
}

/**
 * How wide a name is on one line and on the best two lines, in ems, so that the style sheet can
 * choose its size from the room it has (`100cqw / width`). The same twice for a name that cannot
 * break.
 */
export const nameWidths = (theme: Theme, style: HeadingStyle, text: string, spacing = 0): { one: number; two: number } =>
  lineWidths(headingRuler(theme, style), text, spacing);

/**
 * The width of the widest piece of `text` that cannot break, in ems (a multiple of the font size).
 * `spacing`: letter spacing in ems.
 */
export const longestPiece = (theme: Theme, style: HeadingStyle, text: string, spacing = 0): number =>
  widestPiece(headingRuler(theme, style), text, spacing);

/** The theme with its text font as the heading font, to measure text that is not a heading. */
export const asText = (theme: Theme): Theme => ({ ...theme, fonts: { ...theme.fonts, header: theme.fonts.text?.trim() || theme.fonts.body?.trim() || DEFAULT_FONT } });
