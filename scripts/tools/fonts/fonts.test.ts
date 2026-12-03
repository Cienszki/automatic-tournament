import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONT_FAMILIES, fontFileHref } from '../../../src/features/tournaments/domain/font-files';
import { CSS_FILE, WIDTHS_FILE, fontsCss, fontWidths, unicodeRange } from './build';
import { readMetrics } from './metrics';

const FONTS = path.resolve(__dirname, '..', '..', '..', 'public', 'fonts');
const files = [...new Set(FONT_FAMILIES.flatMap((f) => f.faces.filter((x) => x.part !== 'rest').map((face) => face.file)))];
const read = (file: string) => readMetrics(fs.readFileSync(path.join(FONTS, file)));
/** A demo font without Polish letters; it was like this before it was listed here. */
const INCOMPLETE = new Set(['mitchell/Mitchell.otf']);

describe('the font files', () => {
  it('are described by a style sheet that is up to date (npx tsx scripts/tools/fonts/build.ts)', () => {
    expect(fs.readFileSync(CSS_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(fontsCss());
    expect(fs.readFileSync(WIDTHS_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(fontWidths());
  });

  it('are named in the style sheet by the address a preload uses', () => {
    const css = fontsCss();
    for (const file of files) expect(css).toContain(`url('${fontFileHref(file)}')`);
  });

  it.each(files.filter((f) => !INCOMPLETE.has(f)))('%s has the letters of Polish and Western European languages', (file) => {
    const { has } = read(file);
    const missing = [...'ąćęłńóśźżĄĆĘŁŃÓŚŹŻäöüßéèêñçåøæÄÖÜÉÑÇÅØ0123456789–„”€'].filter((c) => !has(c.codePointAt(0) ?? 0));
    expect(missing).toEqual([]);
  });

  it('keep every character Geist has across its two parts', () => {
    const [latin, other] = ['latin', 'other'].map((part) => read(`geist/Geist-Variable-${part}.woff2`));
    const both = (code: number) => latin.has(code) || other.has(code);
    expect([...'Ąż→Жґ∞'].filter((c) => !both(c.codePointAt(0) ?? 0))).toEqual([]);
    for (let code = 0x20; code < 0x500; code++) expect(latin.has(code) && other.has(code)).toBe(false);
  });
});

describe('font metrics', () => {
  it('reads a woff2 file: the numbers fontTools gives for Oxanium', () => {
    const m = read('oxanium/Oxanium-Regular.woff2');
    expect([m.unitsPerEm, m.ascent, m.descent, m.lineGap]).toEqual([1000, 790, -210, 250]);
    expect(m.averageWidth).toBeGreaterThan(450);
    expect(m.averageWidth).toBeLessThan(530);
    expect(m.has(0x2603)).toBe(false);
  });

  it('reads an OpenType file', () => {
    const m = read('mitchell/Mitchell.otf');
    expect([m.unitsPerEm, m.ascent, m.descent, m.lineGap]).toEqual([1000, 877, -509, 386]);
  });

  it('limits a fallback to the characters of its font', () => {
    expect(unicodeRange((c) => c === 0x41 || (c >= 0x61 && c <= 0x7a))).toBe('U+41,U+61-7A');
  });
});
