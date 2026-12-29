import { describe, expect, it } from 'vitest';
import { teamCrestSchema } from '@/platform/db/schema/json';
import { crestOf, drawingReach, isFlag, logoBackground, logoColor, SLANT, type Pixels } from './crest';

type Rgba = [number, number, number, number?];

/** A picture painted by a function of the pixel. */
function paint(width: number, height: number, at: (x: number, y: number) => Rgba): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b, a = 255] = at(x, y);
    data.set([r, g, b, a], (y * width + x) * 4);
  }
  return { width, height, data };
}

const BLUE: Rgba = [20, 60, 200];
const WHITE: Rgba = [255, 255, 255];
const box = (x: number, y: number, [l, t, r, b]: number[]) => x >= l && x < r && y >= t && y < b;

describe('logoColor', () => {
  it('is the strongest hue, bright enough to be an accent', () => {
    expect(logoColor(paint(80, 80, (x, y) => (box(x, y, [20, 20, 60, 60]) ? BLUE : WHITE)))).toBe('hsl(227 82% 50%)');
  });
  it('is nothing for a grey logo, or one with a speck of colour', () => {
    expect(logoColor(paint(80, 80, (x) => (x % 2 ? [40, 40, 40] : WHITE)))).toBeNull();
    expect(logoColor(paint(80, 80, (x, y) => (x < 6 && y < 6 ? BLUE : WHITE)))).toBeNull();
  });
  it('does not see transparent pixels', () => {
    expect(logoColor(paint(80, 80, (x) => (x < 8 ? BLUE : [200, 0, 0, 0])))).toBe('hsl(227 82% 50%)');
  });
});

describe('logoBackground', () => {
  it('is the even colour around the drawing, noise included', () => {
    expect(logoBackground(paint(60, 60, (x, y) => (box(x, y, [10, 10, 50, 50]) ? BLUE : (x + y) % 2 ? [250, 250, 250] : [252, 252, 252])))).toMatch(/^#f[ac]f[ac]f[ac]$/);
  });
  it('is empty for a see-through logo', () => {
    expect(logoBackground(paint(60, 60, (x, y) => (box(x, y, [10, 10, 50, 50]) ? BLUE : [0, 0, 0, 0])))).toBe('');
  });
  it('is null for a flag: two colours reach the edge, and none is a background', () => {
    expect(logoBackground(paint(160, 100, (_, y) => (y < 50 ? WHITE : [220, 20, 60])))).toBeNull();
  });
});

describe('isFlag', () => {
  it('is a few even areas, noise included; not a photo, nor a drawing on them', () => {
    const noise = (x: number, y: number) => ((x * 7 + y * 13) % 5) - 2;
    const flag = (x: number, y: number): Rgba => (y < 50 ? [250 + noise(x, y), 250, 250] : [220, 20 + noise(x, y), 60]);
    expect(isFlag(paint(160, 100, flag))).toBe(true);
    expect(isFlag(paint(150, 100, (x) => (x < 50 ? BLUE : x < 100 ? WHITE : [200, 30, 30])))).toBe(true);
    expect(isFlag(paint(100, 100, (x, y) => [x * 2, y * 2, (x + y) % 200]))).toBe(false);
    const dog = (x: number, y: number): Rgba => (box(x, y, [40, 20, 120, 90]) ? [x * 2, y * 2, (x * y) % 200] : flag(x, y));
    expect(isFlag(paint(160, 100, dog))).toBe(false);
  });
});

describe('drawingReach', () => {
  it('measures between slanted lines and from top to bottom, in logo widths', () => {
    const r = drawingReach(paint(200, 200, (x, y) => (box(x, y, [50, 40, 150, 160]) ? BLUE : WHITE)), '#ffffff')!;
    expect(r.y).toEqual([0.2, 0.8]);
    // The top left corner reaches furthest left, the bottom right one furthest right.
    expect(r.x[0]).toBeGreaterThanOrEqual(0.25 + SLANT * 0.2 - 0.01);
    expect(r.x[0]).toBeLessThan(0.36);
    expect(r.x[1]).toBeLessThanOrEqual(0.75 + SLANT * 0.8 + 0.01);
    expect(r.x[1]).toBeGreaterThan(0.93);
  });
  it('is not widened by dust', () => {
    const r = drawingReach(paint(200, 200, (x, y) => (box(x, y, [50, 40, 150, 160]) || (x === 198 && y === 198) ? BLUE : WHITE)), '#ffffff')!;
    expect(r.y[1]).toBe(0.8);
  });
  it('is null for an empty picture', () => {
    expect(drawingReach(paint(20, 20, () => WHITE), '#ffffff')).toBeNull();
  });
});

describe('crestOf', () => {
  it('describes a drawn logo completely', () => {
    const crest = crestOf('logo.png', paint(100, 100, (x, y) => (box(x, y, [20, 20, 80, 80]) ? BLUE : WHITE)));
    expect(teamCrestSchema.parse(crest)).toEqual(crest);
    expect(crest).toMatchObject({ logo: 'logo.png', ratio: 1, background: '#ffffff', y: [0.2, 0.8] });
  });
  it('gives a photo only its ratio and colour, taken from the original size', () => {
    const crest = crestOf('flag.png', paint(160, 100, (_, y) => (y < 50 ? WHITE : [220, 20, 60])), { width: 1200, height: 750 });
    expect(teamCrestSchema.parse(crest)).toEqual(crest);
    expect(crest).toEqual({ logo: 'flag.png', ratio: 1.6, color: 'hsl(348 83% 50%)', flag: true });
  });
  it('leaves a wholly empty picture without a reach', () => {
    expect(crestOf('empty.png', paint(20, 20, () => [0, 0, 0, 0]))).toEqual({ logo: 'empty.png', ratio: 1, flag: false });
  });
});
