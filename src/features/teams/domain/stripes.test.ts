import { describe, expect, it } from 'vitest';
import { BAND_H, LEAN, LEAST_STRIPE, PAD, shiftOf, shortName, stripeSizes, stripesFrom } from './stripes';

/** What a browser makes of one of these lengths in a band this wide. */
function pixels(css: string, band: number): number {
  const js = css.replace(/\bcalc\(/g, '(').replace(/([\d.]+)cqw/g, (_, n) => String((Number(n) * band) / 100)).replace(/([\d.]+)px/g, '$1')
    .replace(/\bmin\(/g, 'Math.min(').replace(/\bmax\(/g, 'Math.max(').replace(/\bclamp\(/g, 'clampOf(');
  const clampOf = (lo: number, x: number, hi: number) => Math.max(lo, Math.min(x, hi));
  return new Function('clampOf', `return ${js}`)(clampOf) as number;
}
const sizes = (n: number, band: number) => Object.fromEntries(Object.entries(stripeSizes(n)).map(([k, v]) => [k, pixels(v, band)])) as Record<keyof ReturnType<typeof stripeSizes>, number>;

// Bands: 1920 and 2560 minus the rail; 3440 minus the rail and divided by the 1.45 zoom; a small laptop.
const BANDS = [1200, 1848, 1914, 2323];

describe('the stripes', () => {
  it('fill the band exactly and keep every slanted corner inside it', () => {
    for (const band of BANDS) for (const n of [2, 8, 12, 16, 26]) {
      const s = sizes(n, band);
      expect(2 * PAD + s.wide + (n - 1) * (s.narrow + 3)).toBeCloseTo(band, 0);
    }
    expect(PAD).toBeGreaterThanOrEqual(LEAN);
  });
  it('give the chosen team about half the band, and the others the prototype’s measures', () => {
    const twelve = sizes(12, 1848);
    expect(twelve.wide).toBeCloseTo(1848 * 0.52, 0);
    expect(twelve.narrow).toBeCloseTo((1848 - 96 - 960.96 - 33) / 11, 1);
    expect(twelve.foot).toBeCloseTo(twelve.narrow * 1.402, 0);
    expect(twelve.tile).toBeCloseTo(228.2, 0);
    expect(twelve.font).toBe(13.5);
    expect(twelve.room).toBeGreaterThan(180);
    expect(twelve.room).toBeLessThan(BAND_H);
  });
  it('never make a stripe narrower than a readable crest, wherever the band is shown', () => {
    for (const n of [2, 12, 16, 26, 32, 40]) {
      const band = stripesFrom(n) - 72 - 17;
      expect(sizes(n, band).narrow).toBeGreaterThanOrEqual(LEAST_STRIPE - 0.01);
      expect(sizes(n, band).wide).toBeGreaterThanOrEqual(460);
    }
    expect(stripesFrom(16)).toBe(1080);
    expect(stripesFrom(8)).toBe(1024);
    expect(sizes(32, 1848).narrow).toBeGreaterThanOrEqual(30);
  });
  it('give one team alone the whole band', () => {
    expect(sizes(1, 1848).wide).toBe(1848 - 2 * PAD);
  });
});

describe('a change of team', () => {
  it('moves the stripes between the old and the new choice by the difference of the widths', () => {
    const w = { wide: 900, narrow: 60 };
    expect([1, 4, 8].map((k) => shiftOf(w, k, 2, 6))).toEqual([0, 840, 0]);
    expect(shiftOf(w, 4, 6, 2)).toBe(-840);
  });
});

it('shortens a name to its tag, else its initials', () => {
  expect(shortName('Uncreative Baboons', 'UB')).toBe('UB');
  expect(shortName('Uncreative Baboons', null)).toBe('UB');
  expect(shortName('Statek', null)).toBe('Stat');
});
