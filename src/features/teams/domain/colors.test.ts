import { describe, expect, it } from 'vitest';
import { teamColors, type ColorInput } from './colors';

const team = (id: string, day: number, logoColor: string | null = null): ColorInput => ({ id, registeredAt: `2026-01-${String(day).padStart(2, '0')}T00:00:00.000Z`, logoColor });
const hue = (c: string) => Number(/\d+/.exec(c)![0]);
const gap = (a: string, b: string) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };

describe('the colours of teams', () => {
  it('are their logos’ where the logo has one', () => {
    expect(teamColors([team('a', 1, 'hsl(1 60% 50%)'), team('b', 2, 'hsl(2 60% 50%)')])).toEqual(new Map([['a', 'hsl(1 60% 50%)'], ['b', 'hsl(2 60% 50%)']]));
  });

  it('differ between neighbours without a logo, and from a neighbour’s logo that was there before', () => {
    const list = Array.from({ length: 40 }, (_, i) => team(`team-${i}`, (i * 7) % 28 + 1, i === 0 ? 'hsl(211 80% 56%)' : null));
    const colors = [...teamColors([team('first', 1, 'hsl(95 50% 45%)'), ...list.slice(1)]).values()];
    for (let i = 1; i < colors.length; i++) expect(gap(colors[i - 1], colors[i])).toBeGreaterThanOrEqual(25);
  });

  it('do not change when more teams sign up, wherever they stand', () => {
    const early = Array.from({ length: 12 }, (_, i) => team(`team-${i}`, i + 1));
    const before = teamColors(early);
    const after = teamColors(early.flatMap((t, i) => [team(`new-${i}`, 20), t, team(`late-${i}`, 21, 'hsl(211 80% 56%)')]));
    for (const t of early) expect(after.get(t.id)).toBe(before.get(t.id));
  });

  it('use the palette', () => {
    expect(new Set(teamColors(Array.from({ length: 30 }, (_, i) => team(`t${i}`, 1))).values()).size).toBeGreaterThan(6);
  });
});
