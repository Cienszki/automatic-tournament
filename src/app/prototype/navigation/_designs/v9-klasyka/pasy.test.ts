import { describe, expect, it } from 'vitest';
import { BAND_H, GAP, gutterLeft, pasyLayout, shiftOf, shortName } from './pasy';

// Band widths: 1920 and 2560 minus the 72 px rail; 3440 minus the rail and divided by the 1.45 zoom.
const WIDTHS = [952, 1848, 2488, 2323];

describe('Pasy', () => {
  it('keeps every stripe whole: no slanted corner leaves the band', () => {
    for (const w of WIDTHS) for (const n of [2, 8, 12, 16, 32]) for (const c of [0, Math.floor(n / 2), n - 1]) {
      const l = pasyLayout(w, n, c);
      const first = l.x(0) - l.lean;
      const last = l.x(n - 1) + (c === n - 1 ? l.wide : l.narrow) + l.lean;
      expect(first).toBeGreaterThanOrEqual(0);
      expect(last).toBeLessThanOrEqual(w + 0.5);
      // The stripes fill the band between the paddings.
      expect(last + l.pad - l.lean).toBeCloseTo(w, 0);
    }
  });
  it('gives the chosen team about half the band, and the others room for a readable crest', () => {
    const twelve = pasyLayout(1848, 12, 0);
    expect(twelve.wide).toBeCloseTo(1848 * 0.52, 0);
    expect(twelve.crest).toBe(56);
    const many = pasyLayout(1848, 32, 0);
    expect(many.narrow).toBeGreaterThanOrEqual(30);
    expect(many.crest).toBeGreaterThanOrEqual(24);
    expect(many.wide).toBeGreaterThanOrEqual(640);
  });
  it('starts the first team’s words where the page’s columns start', () => {
    for (const w of [2323, 2488]) {
      const l = pasyLayout(w, 12, 0);
      expect(l.x(0) + l.inset).toBeCloseTo(gutterLeft(w), 5);
    }
    // At 1920 the columns start left of where the slanted edge lets words begin: the safe margin wins.
    const pc = pasyLayout(1848, 12, 0);
    expect(gutterLeft(1848)).toBeLessThan(pc.x(0) + 40);
    expect(pc.inset).toBe(40);
    // At 3440 the columns start far in: the words follow them.
    expect(gutterLeft(2323)).toBeGreaterThan(100);
  });
  it('keeps a margin for a team further along the band', () => {
    expect(pasyLayout(1848, 12, 6).inset).toBe(40);
  });
  it('slides the stripes between the old and the new choice by the difference of the widths', () => {
    const l = pasyLayout(1848, 12, 2);
    const d = l.wide - l.narrow;
    expect(shiftOf(l, 1, 2, 6)).toBe(0);
    expect(shiftOf(l, 4, 2, 6)).toBe(d);
    expect(shiftOf(l, 8, 2, 6)).toBe(0);
    expect(shiftOf(l, 4, 6, 2)).toBe(-d);
    // The arithmetic agrees with the positions.
    const before = pasyLayout(1848, 12, 2);
    const after = pasyLayout(1848, 12, 6);
    for (let k = 0; k < 12; k++) expect(before.x(k) - after.x(k)).toBeCloseTo(shiftOf(l, k, 2, 6), 5);
  });
  it('leaves room along a stripe for a name above its crest', () => {
    const l = pasyLayout(1848, 12, 0);
    expect(l.nameRoom).toBeGreaterThan(180);
    expect(l.nameRoom).toBeLessThan(BAND_H / Math.cos((16 * Math.PI) / 180));
    expect(GAP).toBe(3);
  });
  it('shortens a name to its tag, else its initials', () => {
    expect(shortName('Uncreative Baboons', 'UB')).toBe('UB');
    expect(shortName('Uncreative Baboons', null)).toBe('UB');
    expect(shortName('Statek', null)).toBe('Stat');
  });
});
