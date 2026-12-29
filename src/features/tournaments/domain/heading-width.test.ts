import { describe, expect, it } from 'vitest';
import { themeSchema } from '@/platform/db/schema/json';
import { defaultTheme } from '../../../../scripts/seed/defaults';
import { asText, longestPiece, textWidth } from './heading-width';

const theme = (header: string, custom: { id: string; family: string; type: 'local' | 'google'; category: string; variants: string[]; path?: string }[] = []) =>
  themeSchema.parse({ ...defaultTheme(), fonts: { header, body: 'Inter', custom } });

// Widths measured in Edge with the fonts loaded, in ems at the weight and spacing the page uses.
describe('longestPiece', () => {
  it('is as wide as the browser draws it, a little more at most', () => {
    const measured: [string, 'title' | 'name', string, number, number][] = [
      ['local-logik-extended-bold', 'title', 'DRUŻYNY', -0.05, 6.544],
      ['local-oxanium-extrabold', 'title', 'DRUŻYNY', -0.05, 4.321],
      ['Inter', 'title', 'DRUŻYNY', -0.05, 4.652],
      ['Inter', 'title', 'TEAMS', -0.05, 3.459],
      ['Inter', 'name', 'Siusiaczki', 0, 5.044],
      ['Inter', 'name', 'HoundGaming', 0, 6.905],
      ['local-logik-extended-bold', 'name', 'Nafeedowalem', 0, 9.769],
    ];
    for (const [header, style, text, spacing, width] of measured) {
      const estimate = longestPiece(theme(header), style, text, spacing);
      expect(estimate, header).toBeGreaterThanOrEqual(width );
      expect(estimate, header).toBeLessThan(width * 1.03);
    }
  });

  it('counts the widest word, and breaks after a hyphen and between ideographs', () => {
    const t = theme('local-oxanium-extrabold');
    expect(longestPiece(t, 'name', 'Randomowe Jasie')).toBe(longestPiece(t, 'name', 'Randomowe'));
    expect(longestPiece(t, 'name', 'LATE-GAMING')).toBe(longestPiece(t, 'name', 'GAMING'));
    expect(longestPiece(t, 'name', '龙战队')).toBeCloseTo(1.005);
    expect(longestPiece(t, 'name', 'A战队B')).toBeCloseTo(1.005);
  });

  it('takes an accented letter for its base, another script’s for a wide one, and a font nobody measured for a wide font', () => {
    const t = theme('local-oxanium-extrabold');
    expect(longestPiece(t, 'name', 'ÀÑ')).toBe(longestPiece(t, 'name', 'AN'));
    expect(longestPiece(t, 'name', 'Команда')).toBeCloseTo(7 * 0.75 * 1.005);
    const uploaded = theme('mine', [{ id: 'mine', family: 'My Font', type: 'local', category: 'sans-serif', variants: ['400'], path: 'https://x.test/f.woff2' }]);
    expect(longestPiece(uploaded, 'name', 'Bociarnia')).toBeGreaterThan(longestPiece(theme('Inter'), 'name', 'Bociarnia') * 1.2);
  });

  it('never divides by nothing', () => {
    expect(textWidth(theme('Inter'), 'name', '  ', { lines: 2 })).toBeGreaterThan(0);
    expect(longestPiece(theme('Inter'), 'name', '  ')).toBeGreaterThan(0);
  });
});

describe('textWidth', () => {
  const t = theme('local-oxanium-extrabold');
  const one = (text: string) => textWidth(t, 'name', text);

  it('is the whole line, spaces included', () => {
    expect(one('Randomowe Jasie')).toBeGreaterThan(one('Randomowe') + one('Jasie'));
    expect(one('Bociarnia')).toBe(longestPiece(t, 'name', 'Bociarnia'));
  });

  it('breaks two lines where the longer of them is shortest, only between words', () => {
    expect(textWidth(t, 'name', 'Klub Smakoszy Dota', { lines: 2 })).toBe(one('Klub Smakoszy'));
    expect(textWidth(t, 'name', 'Bociarnia', { lines: 2 })).toBe(one('Bociarnia'));
    expect(textWidth(t, 'name', 'LATE-GAMING', { lines: 2 })).toBe(one('LATE-GAMING'));
  });

  it("measures the theme's text font when asked for text", () => {
    expect(textWidth(asText(t), 'name', 'Doge')).toBe(textWidth(theme('Inter'), 'name', 'Doge'));
  });
});
