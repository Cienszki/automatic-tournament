// How wide a run of text is in a font whose letters were measured beforehand, so that a style sheet can
// pick a size at which it fits its box before the font has loaded. A `Ruler` is small and plain (about
// 0.6 kB): the server makes one from a tournament's theme (`headingRuler` in the tournaments feature),
// and the browser measures with it any text that a visitor's choice brings up.

/** The characters with a width, in the order of a ruler's widths (scripts/tools/fonts/build.ts). */
export const RULED = `${Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')}ĄĆĘŁŃÓŚŹŻąćęłńóśźż`;

export interface Ruler {
  /** Each character's width in thousandths of the font size, comma-separated; empty for one the font has not. */
  widths: string;
  /** Multiplies every width: above 1 for a font nobody measured. */
  factor: number;
}

/** Rounding. The widths are the browser's own, up to kerning, which only narrows text. */
const MARGIN = 1.005;
const IDEOGRAPH = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const INDEX = new Map([...RULED].map((c, i) => [c, i]));
const parsed = new Map<string, number[]>();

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

/** The width of a run of text, in ems. */
export function runWidth({ widths, factor }: Ruler, text: string, spacing = 0): number {
  const table = numbers(widths);
  return [...text].reduce((sum, c) => sum + characterWidth(c, table) * factor + spacing, 0);
}

/**
 * The narrowest box a text fits on one line and on the best two lines, in ems. The same twice for a
 * text that cannot break.
 */
export function lineWidths(ruler: Ruler, text: string, spacing = 0): { one: number; two: number } {
  const width = (s: string) => runWidth(ruler, s, spacing);
  const words = text.trim().split(/\s+/);
  const one = Math.max(0.5, width(words.join(' '))) * MARGIN;
  const two = words.slice(1).reduce((best, _, i) => {
    const lines = [words.slice(0, i + 1), words.slice(i + 1)].map((w) => width(w.join(' ')));
    return Math.min(best, Math.max(...lines) * MARGIN);
  }, one);
  return { one, two };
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

/** The width of the widest piece of a text that cannot break, in ems. */
export const widestPiece = (ruler: Ruler, text: string, spacing = 0): number =>
  Math.max(0.5, ...pieces(text).map((piece) => runWidth(ruler, piece, spacing))) * MARGIN;
