// How wide a piece of a theme's heading text is, so that a page can choose a size at which it fits
// its box before any font file has loaded: no text runs out of its box or breaks inside a word, and
// none is smaller than it must be. Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { faceFor } from './font-files';
import { FONT_WIDTHS, MEASURED } from './font-widths';
import { fontFamily, primaryFamily } from './fonts';

/** The two heading styles: a page's title (its font class and weight 900) and a name (bold). */
export type HeadingStyle = 'title' | 'name';

const WEIGHT: Record<HeadingStyle, number> = { title: 900, name: 700 };
/** What a theme without a heading font uses: the families of the two font classes. */
const DEFAULT_FAMILY: Record<HeadingStyle, string> = { title: 'Logik Wide Black', name: 'Logik' };

/** The variable file is measured at its regular weight; its bolder letters are this much wider. */
const VARIABLE: Record<string, Record<HeadingStyle, number>> = { GeistSans: { title: 1.1, name: 1.065 } };

/** An uploaded or Google font is not measured: taken to be as wide as the widest of the site's own. */
const UNKNOWN_FONT = 1.35;
/** Rounding. The widths are the browser's own, up to kerning, which only narrows text. */
const MARGIN = 1.005;
const IDEOGRAPH = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

const INDEX = new Map([...MEASURED].map((c, i) => [c, i]));
const REFERENCE = 'geist/Geist-Variable-latin.woff2';
const parsed = new Map<string, number[]>();

function widthsOf(file: string): number[] {
  let widths = parsed.get(file);
  if (!widths) parsed.set(file, (widths = (FONT_WIDTHS[file] ?? FONT_WIDTHS[REFERENCE]).split(',').map(Number)));
  return widths;
}

function characterWidth(char: string, widths: number[]): number {
  const known = (c: string) => widths[INDEX.get(c) ?? -1] || 0;
  // An accented Latin letter is as wide as its base.
  const width = known(char) || known(char.normalize('NFD')[0]);
  if (width) return width / 1000;
  return IDEOGRAPH.test(char) ? 1 : 0.75;
}

/** The measured file of a theme's headings and what to multiply its widths by. */
function headingFace(theme: Theme, style: HeadingStyle): { file: string; factor: number } {
  const header = theme.fonts.header?.trim();
  const family = header ? primaryFamily(fontFamily(header, theme.fonts.custom)) : DEFAULT_FAMILY[style];
  const face = family ? faceFor(family, WEIGHT[style]) : null;
  return face && family ? { file: face.file, factor: VARIABLE[family]?.[style] ?? 1 } : { file: REFERENCE, factor: UNKNOWN_FONT };
}

/** Pieces a line may break between: words, after a hyphen, and any two ideographs. */
const pieces = (text: string): string[] => text.trim().split(/\s+|(?<=[-–—/])/u).flatMap((word) => {
  const out = [''];
  for (const char of word) {
    if (IDEOGRAPH.test(char)) out.push(char, '');
    else out[out.length - 1] += char;
  }
  return out.filter(Boolean);
});

/**
 * The width of the widest piece of `text` that cannot break, in ems (a multiple of the font size).
 * `spacing`: letter spacing in ems.
 */
export function longestPiece(theme: Theme, style: HeadingStyle, text: string, spacing = 0): number {
  const { file, factor } = headingFace(theme, style);
  const widths = widthsOf(file);
  const width = (piece: string) => [...piece].reduce((sum, c) => sum + characterWidth(c, widths) * factor + spacing, 0);
  return Math.max(0.5, ...pieces(text).map(width)) * MARGIN;
}
