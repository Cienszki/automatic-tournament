import { describe, expect, it } from 'vitest';
import type { Theme } from '@/platform/db/schema/json';
import { FOREIGN_FONT_DISPLAY } from './font-files';
import { themeStyle } from './theme-style';

const theme = (fonts: Partial<Theme['fonts']> = {}, colors: Partial<Theme['colors']> = {}): Theme => ({
  version: 1,
  colors: {
    primary: 'hsl(345, 75%, 31%)', secondary: '#D4AF37', accent: '#8B1538', background: 'hsl(240 17% 6%)',
    card: 'hsl(240 15% 10%)', text: 'hsl(0 0% 100%)', mutedText: 'hsl(240 8% 66%)', border: 'hsl(240 16% 20%)',
    ...colors,
  },
  fonts: { header: '', body: '', custom: [], ...fonts },
  background: {}, navbar: { style: 'solid' }, card: {}, mode: 'dark', logos: {},
});

describe('themeStyle', () => {
  it('declares the variables on :root, hsl() colours as they are, and the tournament background on the page', () => {
    const { css } = themeStyle(theme());
    expect(css).toContain(':root{--tournament-primary:hsl(345, 75%, 31%);');
    expect(css).toContain('--tournament-background:hsl(240 17% 6%)');
    expect(css).toContain('html{background:var(--tournament-bg-gradient,var(--tournament-background');
  });

  it('gives headings, text, readable text and rules the theme’s fonts, as the old font applier did', () => {
    const { css } = themeStyle(theme({
      header: 'local-oxanium-extrabold', body: 'var(--font-geist-sans)', text: 'local-oxanium', readable: 'local-logik-6', rulesContent: 'local-logik-6',
    }));
    expect(css).toMatch(/h1,h2,h3,h4,h5,h6,\.font-heading,[^{]*\{font-family:'Oxanium ExtraBold', 'Oxanium ExtraBold Fallback', sans-serif!important\}/);
    expect(css).toMatch(/body,body p,body span,[^{]*\{font-family:'Oxanium', 'Oxanium Fallback', sans-serif!important\}/);
    expect(css).toMatch(/\.player-name,[^{]*\{font-family:'Logik 6', 'Logik 6 Fallback', sans-serif!important\}/);
    expect(css).toMatch(/\.font-rules-content,[^{]*\{font-family:'Logik 6', 'Logik 6 Fallback', sans-serif!important\}/);
    expect(css).toContain('h1 span,');
  });

  it('adds no font rule for a role the theme leaves empty', () => {
    expect(themeStyle(theme()).css).not.toContain('font-family');
  });

  it('declares an uploaded font from its https address and refuses any other address', () => {
    const { css } = themeStyle(theme({
      header: 'up',
      custom: [
        { id: 'up', family: 'Uploaded', type: 'local', variants: ['400'], category: 'display', path: 'https://cdn.example.com/f/Uploaded.woff2' },
        { id: 'bad', family: 'Bad', type: 'local', variants: ['400'], category: 'display', path: 'https://x.example.com/a.ttf") ; } body{display:none' },
        { id: 'plain', family: 'Plain', type: 'local', variants: ['400'], category: 'display', path: 'http://x.example.com/a.ttf' },
      ],
    }));
    expect(css).toContain(`@font-face{font-family:'Uploaded';src:url("https://cdn.example.com/f/Uploaded.woff2") format('woff2');font-display:${FOREIGN_FONT_DISPLAY}}`);
    expect(css).not.toContain('display:none');
    expect(css).not.toContain('http://x.example.com');
    expect(css).toContain(".font-uploaded{font-family:'Uploaded',var(--font-geist-sans),sans-serif}");
  });

  it('loads a Google font only when a role of the theme uses it', () => {
    const montserrat = { id: 'google-montserrat', family: 'Montserrat', type: 'google' as const, variants: ['400', '700', 'italic'], category: 'sans-serif' };
    expect(themeStyle(theme({ custom: [montserrat] })).googleFontUrls).toEqual([]);
    expect(themeStyle(theme({ navbar: 'google-montserrat', custom: [montserrat] })).googleFontUrls)
      .toEqual(['https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&display=' + FOREIGN_FONT_DISPLAY]);
  });

  it('never lets a value close the style element', () => {
    const { css } = themeStyle(theme({}, { primary: '</style><script>alert(1)</script>' }));
    expect(css).not.toMatch(/<\/?style|<script/i);
  });
});
