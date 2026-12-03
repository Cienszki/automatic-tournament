import { describe, expect, it } from 'vitest';
import { fontFamily, primaryFamily, safeFamily } from './fonts';

describe('fontFamily', () => {
  it('gives the site’s own fonts the families the old pages used, each with its size-adjusted fallback', () => {
    expect(fontFamily('logik')).toBe('var(--font-logik)');
    expect(fontFamily('logik-readable')).toBe('var(--font-logik-4)');
    expect(fontFamily('local-logik-extended-bold')).toBe("'Logik Extended Bold', 'Logik Extended Bold Fallback', sans-serif");
    expect(fontFamily('local-oxanium-extrabold')).toBe("'Oxanium ExtraBold', 'Oxanium ExtraBold Fallback', sans-serif");
    expect(fontFamily('local-oxanium')).toBe("'Oxanium', 'Oxanium Fallback', sans-serif");
    expect(fontFamily('local-mitchell')).toBe("'Mitchell', 'Mitchell Fallback', cursive");
    expect(fontFamily('local-space-mono')).toBe("'Space Mono', 'Space Mono Fallback', monospace");
  });

  it('finds the theme’s own fonts by id', () => {
    const custom = [{ id: 'google-montserrat', family: 'Montserrat' }];
    expect(fontFamily('google-montserrat', custom)).toBe("'Montserrat', var(--font-geist-sans), sans-serif");
  });

  it('gives anything else the default sans-serif, a CSS value too, as the old pages did', () => {
    expect(fontFamily('var(--font-neon-bines)')).toBe('var(--font-geist-sans)');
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

  it('knows which family’s file a font-family value loads', () => {
    expect(primaryFamily(fontFamily('local-oxanium-extrabold'))).toBe('Oxanium ExtraBold');
    expect(primaryFamily(fontFamily('logik-readable'))).toBe('Logik 4');
    expect(primaryFamily(fontFamily('unknown'))).toBe('GeistSans');
    expect(primaryFamily(fontFamily('google-montserrat', [{ id: 'google-montserrat', family: 'Montserrat' }]))).toBe('Montserrat');
    expect(primaryFamily('Inter')).toBeNull();
    expect(primaryFamily('var(--font-neon-bines)')).toBeNull();
  });
});
