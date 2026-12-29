// How wide a piece of a theme's heading text is, so that a page can choose a size at which it fits
// its box before any font file has loaded: no text runs out of its box or breaks inside a word, and
// none is smaller than it must be. Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { faceFor } from './font-files';
import { FONT_WIDTHS, MEASURED } from './font-widths';
import { DEFAULT_FONT, fontFamily, primaryFamily } from './fonts';
import { GEIST_WIDTHS } from './geist-widths';

/** The two heading styles: a page's title (its font class and weight 900) and a name (bold). */
export type HeadingStyle = 'title' | 'name';

const WEIGHT = { title: 900, name: 700 } as const;
/** What a theme without a heading font uses: the families of the two font classes. */
const DEFAULT_FAMILY: Record<HeadingStyle, string> = { title: 'Logik Wide Black', name: 'Logik' };

/** An uploaded or Google font is not measured: taken to be as wide as the widest of the site's own. */
const UNKNOWN_FONT = 1.35;
/** Rounding. The widths are the browser's own, up to kerning, which only narrows text. */
const MARGIN = 1.005;
const IDEOGRAPH = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

const INDEX = new Map([...MEASURED].map((c, i) => [c, i]));
const parsed = new Map<string, number[]>();

/** A table's text as numbers, once. */
function numbers(text: string): number[] {
  let widths = parsed.get(text);
  if (!widths) parsed.set(text, (widths = text.split(',').map(Number)));
  return widths;
}

function characterWidth(char: string, widths: number[]): number {
  const known = (c: string) => widths[INDEX.get(c) ?? -1] || 0;
  // An accented Latin letter is as wide as its base.
  const width = known(char) || known(char.normalize('NFD')[0]);
  if (width) return width / 1000;
  return IDEOGRAPH.test(char) ? 1 : 0.75;
}

/** The widths of a theme's heading letters and what to multiply them by. */
function headingLetters(theme: Theme, style: HeadingStyle): { widths: number[]; factor: number } {
  const header = theme.fonts.header?.trim();
  const family = header ? primaryFamily(fontFamily(header, theme.fonts.custom)) : DEFAULT_FAMILY[style];
  const face = family ? faceFor(family, WEIGHT[style]) : null;
  const measured = family === 'GeistSans' ? GEIST_WIDTHS[WEIGHT[style]] : face && FONT_WIDTHS[face.file];
  return measured ? { widths: numbers(measured), factor: 1 } : { widths: numbers(GEIST_WIDTHS[WEIGHT[style]]), factor: UNKNOWN_FONT };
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

/** The width of a run of text, in ems. */
function runWidth(theme: Theme, style: HeadingStyle, spacing: number): (text: string) => number {
  const { widths, factor } = headingLetters(theme, style);
  return (text) => [...text].reduce((sum, c) => sum + characterWidth(c, widths) * factor + spacing, 0);
}

/**
 * How wide a name is on one line and on the best two lines, in ems, so that the style sheet can
 * choose its size from the room it has (`100cqw / width`). The same twice for a name that cannot
 * break.
 */
export function nameWidths(theme: Theme, style: HeadingStyle, text: string, spacing = 0): { one: number; two: number } {
  const width = runWidth(theme, style, spacing);
  const words = text.trim().split(/\s+/);
  const one = Math.max(0.5, width(words.join(' '))) * MARGIN;
  const two = words.slice(1).reduce((best, _, i) => {
    const lines = [words.slice(0, i + 1), words.slice(i + 1)].map((w) => width(w.join(' ')));
    return Math.min(best, Math.max(...lines) * MARGIN);
  }, one);
  return { one, two };
}

/**
 * The width of the widest piece of `text` that cannot break, in ems (a multiple of the font size).
 * `spacing`: letter spacing in ems.
 */
export function longestPiece(theme: Theme, style: HeadingStyle, text: string, spacing = 0): number {
  return Math.max(0.5, ...pieces(text).map(runWidth(theme, style, spacing))) * MARGIN;
}

/** The theme with its text font as the heading font, to measure text that is not a heading. */
export const asText = (theme: Theme): Theme => ({ ...theme, fonts: { ...theme.fonts, header: theme.fonts.text?.trim() || theme.fonts.body?.trim() || DEFAULT_FONT } });
