// Writes src/app/fonts.css: the @font-face rules of the site's own fonts and, for each, a fallback
// font with the same size, so that text does not move when the file arrives. And
// src/features/tournaments/domain/font-widths.ts: how wide each file's characters are, so that the
// server can tell whether a name fits its box.
//
//   npx tsx scripts/tools/fonts/build.ts           writes both files
//   npx tsx scripts/tools/fonts/build.ts --check   exits with 1 when one is out of date
//
// The table of families and files is src/features/tournaments/domain/font-files.ts; the numbers
// come from the files themselves (./metrics). Run it after either changes; a test checks it.
//
// Geist is split in two by character (both parts together hold every glyph of the package's file),
// with the characters below U+180, U+2000-206F, the euro, trade mark, minus and arrow signs first:
//   python -m fontTools.subset Geist-Variable.woff2 --unicodes=... --layout-features=* --name-IDs=* --flavor=woff2
//
// Converting a font to woff2 (lossless, every glyph kept), with Python's fontTools and brotli:
//   python -c "import sys; from fontTools.ttLib import TTFont; t = TTFont(sys.argv[1], recalcTimestamp=False); t.flavor = 'woff2'; t.save(sys.argv[2])" in.ttf out.woff2

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FONT_DISPLAY, FONT_FAMILIES, FONT_VARIABLES, fallbackName, familyStack, fontFileHref, fontFormat, type FontFace, type FontFamily,
} from '../../../src/features/tournaments/domain/font-files';
import { readMetrics, type FontMetrics } from './metrics';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const CSS_FILE = path.join(ROOT, 'src', 'app', 'fonts.css');
export const WIDTHS_FILE = path.join(ROOT, 'src', 'features', 'tournaments', 'domain', 'font-widths.ts');

/**
 * The fonts the fallbacks are made of: names to try (Windows and macOS, then Android, then Linux)
 * and the average letter width of the first, per em, measured with ./metrics on Windows' own files
 * (arial.ttf, arialbd.ttf, cour.ttf). Roboto and Liberation Sans are within 2% of Arial.
 */
const LOCAL = {
  sans: { names: ['Arial', 'ArialMT', 'Roboto', 'Roboto-Regular', 'Liberation Sans'], width: 0.4762 },
  bold: { names: ['Arial Bold', 'Arial-BoldMT', 'Roboto Bold', 'Roboto-Bold', 'Liberation Sans Bold'], width: 0.5101 },
  mono: { names: ['Courier New', 'CourierNewPSMT', 'Liberation Mono'], width: 0.6001 },
};

/** The default sans-serif's fallback stands in for every character, as next/font's did. */
const DEFAULT_FAMILY = 'GeistSans';

/** Files whose letters look bold, whatever weight they are declared at. */
const BOLD_FILE = /Bold|Black|logik-[234]\.|logik-6|extended-8/;

/** The characters a fallback stands in for: Latin letters, digits and common punctuation. */
const LATIN: readonly (readonly [number, number])[] = [[0x20, 0x7e], [0xa0, 0x17f], [0x2010, 0x203a], [0x20ac, 0x20ac]];

/**
 * The `unicode-range` of those the font itself has. Any other character (Cyrillic, an arrow) must
 * not take the fallback: it goes on to the next family of the stack, at its normal size, as it
 * always did once the font had loaded.
 */
export function unicodeRange(has: (code: number) => boolean, within = LATIN): string {
  const parts: string[] = [];
  const hex = (n: number) => n.toString(16).toUpperCase();
  for (const [from, to] of within) {
    for (let start = from; start <= to; start++) {
      if (!has(start)) continue;
      let end = start;
      while (end < to && has(end + 1)) end++;
      parts.push(`U+${hex(start)}${end > start ? `-${hex(end)}` : ''}`);
      start = end;
    }
  }
  return parts.join(',');
}

const percent = (n: number): string => `${(n * 100).toFixed(2)}%`;

function fallbackFace(family: FontFamily, face: FontFace, metrics: FontMetrics): string {
  const local = family.fallback === 'mono' ? LOCAL.mono : BOLD_FILE.test(face.file) ? LOCAL.bold : LOCAL.sans;
  const size = metrics.averageWidth / metrics.unitsPerEm / local.width;
  const em = metrics.unitsPerEm * size;
  return `@font-face{font-family:'${fallbackName(family.family)}';src:${local.names.map((n) => `local('${n}')`).join(',')};font-weight:${face.weight};`
    + `size-adjust:${percent(size)};ascent-override:${percent(metrics.ascent / em)};descent-override:${percent(-metrics.descent / em)};`
    + `line-gap-override:${percent(metrics.lineGap / em)}${family.family === DEFAULT_FAMILY ? '' : `;unicode-range:${unicodeRange(metrics.has)}`}}`;
}

export function fontsCss(): string {
  const lines: string[] = [
    '/* Written by scripts/tools/fonts/build.ts from src/features/tournaments/domain/font-files.ts. Do not edit. */',
  ];
  for (const family of FONT_FAMILIES) {
    for (const face of family.faces) {
      const metrics = readMetrics(fs.readFileSync(path.join(ROOT, 'public', 'fonts', face.file)));
      const part = face.part ? `;unicode-range:${unicodeRange(metrics.has, [[0x20, 0xffff]])}` : '';
      lines.push(
        `@font-face{font-family:'${family.family}';src:url('${fontFileHref(face.file)}') format('${fontFormat(face.file)}');`
        + `font-weight:${face.weight};font-style:normal;font-display:${FONT_DISPLAY}${part}}`,
      );
      if (face.part !== 'rest') lines.push(fallbackFace(family, face, metrics));
    }
  }
  const variables = Object.entries(FONT_VARIABLES)
    .map(([name, family]) => `${name}:${familyStack(family)}${family === DEFAULT_FAMILY ? '' : ', Arial'}`).join(';');
  lines.push(`:root{${variables}}`);
  return `${lines.join('\n')}\n`;
}

/** The characters whose widths are kept: printable ASCII and the Polish letters. */
const MEASURED = `${Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')}ĄĆĘŁŃÓŚŹŻąćęłńóśźż`;

export function fontWidths(): string {
  const files = [...new Set(FONT_FAMILIES.flatMap((f) => f.faces.filter((x) => x.part !== 'rest').map((x) => x.file)))];
  const lines = files.map((file) => {
    const m = readMetrics(fs.readFileSync(path.join(ROOT, 'public', 'fonts', file)));
    const widths = [...MEASURED].map((c) => {
      const units = m.advance(c.codePointAt(0) ?? 0);
      return units === null ? '' : Math.round((units / m.unitsPerEm) * 1000);
    });
    return `  '${file}': '${widths.join(',')}',`;
  });
  return [
    '// Written by scripts/tools/fonts/build.ts from ./font-files and the files themselves. Do not edit.',
    '',
    "/** The characters, in the order of each file's widths. */",
    `export const MEASURED = ${JSON.stringify(MEASURED)};`,
    '',
    '/** By file: the width of each character in thousandths of the font size, empty when the file has none. */',
    'export const FONT_WIDTHS: Readonly<Record<string, string>> = {',
    ...lines,
    '};',
    '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [file, text] of [[CSS_FILE, fontsCss()], [WIDTHS_FILE, fontWidths()]]) {
    const name = path.relative(ROOT, file);
    if (!process.argv.includes('--check')) {
      fs.writeFileSync(file, text);
      console.log(`wrote ${name}`);
    } else if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) {
      console.error(`${name} is out of date: run npx tsx scripts/tools/fonts/build.ts`);
      process.exitCode = 1;
    }
  }
}
