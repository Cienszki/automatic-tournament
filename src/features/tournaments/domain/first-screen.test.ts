import { describe, expect, it } from 'vitest';
import type { Theme } from '@/platform/db/schema/json';
import { firstScreen, rulesFonts, textFonts } from './first-screen';
import { themeStyle } from './theme-style';

const theme = (fonts: Partial<Theme['fonts']> = {}): Theme => ({
  version: 1,
  colors: { primary: '#f00', secondary: '#0f0', accent: '#00f', background: '#000', card: '#111', text: '#fff', mutedText: '#aaa', border: '#333' },
  fonts: { header: '', body: '', custom: [], ...fonts },
  background: {}, navbar: { style: 'solid' }, card: {}, mode: 'dark', logos: {},
});

const files = (t: Theme) => firstScreen(t).fonts.map((f) => f.href.replace(/^\/fonts\/|\?v=\d+$/g, ''));

describe('firstScreen', () => {
  it('asks for the text’s weights and the title’s file, and nothing the theme names only elsewhere', () => {
    expect(files(theme({
      header: 'local-oxanium-extrabold', body: 'var(--font-geist-sans)', text: 'local-oxanium', readable: 'local-logik-6', rulesContent: 'local-logik-3', navbar: 'logik',
    }))).toEqual(['oxanium/Oxanium-Regular.woff2', 'oxanium/Oxanium-Medium.woff2', 'oxanium/Oxanium-ExtraBold.woff2']);
    expect(files(theme({ header: 'local-logik-extended-bold', text: 'local-logik-6' }))).toEqual(['logik/logik-6.woff2', 'logik/Logik-ExtendedBold.woff2']);
  });

  it('asks for one file once when both roles use it', () => {
    expect(files(theme({ header: 'var(--font-neon-bines)', body: 'var(--font-space-mono)' }))).toEqual(['geist/Geist-Variable-latin.woff2']);
  });

  it('adds the navbar’s font only when the theme gives text none', () => {
    expect(files(theme())).toEqual(['geist/Geist-Variable-latin.woff2', 'logik/logik-extended-10.woff2']);
    expect(files(theme({ navbar: 'local-space-mono' }))).toEqual(['geist/Geist-Variable-latin.woff2', 'space-mono/SpaceMono-Regular.woff2']);
    expect(files(theme({ body: 'geist', navbar: 'local-space-mono' }))).toEqual(['geist/Geist-Variable-latin.woff2']);
  });

  it('gives the preload the exact address of the style sheet, also from an asset origin', () => {
    expect(firstScreen(theme({ text: 'local-logik-6', header: 'local-logik-6' }), 'https://assets.example').fonts).toEqual([
      { href: expect.stringMatching(/^https:\/\/assets\.example\/fonts\/logik\/logik-6\.woff2\?v=\d+$/) as string, type: 'font/woff2' },
    ]);
  });

  it('asks for an uploaded font at the address its @font-face has, and for none that is refused there', () => {
    const custom = [
      { id: 'up', family: 'Uploaded', type: 'local' as const, variants: ['400'], category: 'display', path: 'https://cdn.example.com/f/Up.otf?alt=media&token=1' },
      { id: 'bad', family: 'Bad', type: 'local' as const, variants: ['400'], category: 'display', path: 'https://x.example.com/a.ttf") ; } body{display:none' },
      { id: 'plain', family: 'Plain', type: 'local' as const, variants: ['400'], category: 'display', path: 'http://x.example.com/a.ttf' },
      { id: 'noext', family: 'No Ext', type: 'local' as const, variants: ['400'], category: 'display', path: 'https://cdn.example.com/font' },
    ];
    const uploaded = theme({ text: 'up', header: 'noext', custom });
    expect(firstScreen(uploaded).fonts).toEqual([
      { href: 'https://cdn.example.com/f/Up.otf?alt=media&token=1', type: 'font/otf' }, { href: 'https://cdn.example.com/font' },
    ]);
    for (const { href } of firstScreen(uploaded).fonts) expect(themeStyle(uploaded).css).toContain(`url("${href}")`);
    expect(firstScreen(theme({ text: 'bad', header: 'plain', custom })).fonts).toEqual([]);
  });

  it('opens the connections of a Google font the theme uses, whose files its own style sheet names', () => {
    const custom = [{ id: 'g', family: 'Montserrat', type: 'google' as const, variants: ['400'], category: 'sans-serif' }];
    expect(firstScreen(theme({ text: 'g', header: 'g', custom }))).toEqual({
      fonts: [],
      preconnect: [{ href: 'https://fonts.googleapis.com', cors: false }, { href: 'https://fonts.gstatic.com', cors: true }],
    });
    expect(firstScreen(theme({ text: 'geist', custom })).preconnect).toEqual([]);
  });

  it('names the text’s file of another weight for a page that starts with it', () => {
    expect(textFonts(theme({ text: 'local-oxanium', header: 'local-oxanium-extrabold' }), [700]).map((f) => f.href)).toEqual([expect.stringContaining('oxanium/Oxanium-Bold.woff2')]);
    expect(textFonts(theme(), [700])).toEqual(firstScreen(theme({ body: 'geist' })).fonts);
  });

  it('names the files of the rules, in their own font or in the text’s', () => {
    const names = (t: Theme) => rulesFonts(t, [400, 600]).map((f) => f.href.replace(/^\/fonts\/|\?v=\d+$/g, ''));
    expect(names(theme({ text: 'local-oxanium', rulesContent: 'local-logik-6' }))).toEqual(['logik/logik-6.woff2']);
    expect(names(theme({ text: 'local-oxanium' }))).toEqual(['oxanium/Oxanium-Regular.woff2', 'oxanium/Oxanium-SemiBold.woff2']);
  });

  it('treats a custom entry that names one of the site’s fonts as that font', () => {
    const custom = [{ id: 'mine', family: 'Logik 6', type: 'local' as const, variants: ['400'], category: 'display', path: '/fonts/logik/logik-6.ttf' }];
    expect(files(theme({ text: 'mine', header: 'mine', custom }))).toEqual(['logik/logik-6.woff2']);
  });
});
