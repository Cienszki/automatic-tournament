import { describe, expect, it } from 'vitest';
import { fontFamily, safeFamily } from './fonts';

describe('fontFamily', () => {
  it('gives the site’s own fonts the families the old pages used', () => {
    expect(fontFamily('logik')).toBe('var(--font-logik)');
    expect(fontFamily('logik-readable')).toBe('var(--font-logik-4)');
    expect(fontFamily('local-logik-extended-bold')).toBe("'Logik Extended Bold', sans-serif");
    expect(fontFamily('local-oxanium-extrabold')).toBe("'Oxanium ExtraBold', sans-serif");
    expect(fontFamily('local-oxanium')).toBe("'Oxanium', sans-serif");
    expect(fontFamily('local-mitchell')).toBe("'Mitchell', cursive");
    expect(fontFamily('local-space-mono')).toBe("'Space Mono', monospace");
  });

  it('finds the theme’s own fonts by id', () => {
    const custom = [{ id: 'google-montserrat', family: 'Montserrat' }];
    expect(fontFamily('google-montserrat', custom)).toBe("'Montserrat', var(--font-geist-sans), sans-serif");
  });

  it('passes a next/font variable and falls back to the default sans-serif for anything else', () => {
    expect(fontFamily('var(--font-neon-bines)')).toBe('var(--font-neon-bines)');
    expect(fontFamily('var(--font-geist-sans)')).toBe('var(--font-geist-sans)');
    expect(fontFamily('Comic Sans')).toBe('var(--font-geist-sans)');
    expect(fontFamily('var(--x); color: red')).toBe('var(--font-geist-sans)');
  });

  it('refuses a custom family name that could break out of CSS', () => {
    expect(fontFamily('evil', [{ id: 'evil', family: "x'}body{display:none" }])).toBe('var(--font-geist-sans)');
    expect(safeFamily('Noto Sans SC')).toBe('Noto Sans SC');
    expect(safeFamily('Шрифт Кириллица')).toBe('Шрифт Кириллица');
    expect(safeFamily('a"b')).toBeNull();
  });
});
