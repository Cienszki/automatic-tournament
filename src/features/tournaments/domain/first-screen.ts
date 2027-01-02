// What the first screen of every page of a tournament needs before it can look right: the font
// files its text uses and the background image. The tournament layout preloads exactly these, so
// they are asked for with the HTML instead of after the style sheet and the layout (WP-09a).
// Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { faceFor, fontFileHref } from './font-files';
import { DEFAULT_FONT, fontFamily, primaryFamily, safeFamily } from './fonts';
import { fontFileUrl, googleFontUrls } from './theme-style';

export interface FontPreload {
  href: string;
  /** Left out for an uploaded font whose name does not say what it is. */
  type?: string;
}

export interface FirstScreen {
  fonts: FontPreload[];
  /** Other hosts a font of the first screen comes from. `cors`: fonts are fetched without cookies. */
  preconnect: { href: string; cors: boolean }[];
}

// The weights that text in the first screen of every place uses: running text, and the page's title.
// 500 is not among them (measured on every place of every tournament, WP-11); a page that starts with
// another weight asks for it itself (`textFonts`).
const TEXT_WEIGHTS = [400];
const TITLE_WEIGHTS = [900];

const MIME: Readonly<Record<string, string>> = { woff2: 'font/woff2', woff: 'font/woff', otf: 'font/otf', ttf: 'font/ttf' };
const extension = (href: string): string => new URL(href, 'https://localhost').pathname.split('.').pop()?.toLowerCase() ?? '';

const named = (font: string | undefined): string | null => (font?.trim() ? font : null);

/** The files one role's text loads; nothing for a Google font (its style sheet names the files). */
function filesOf(theme: Theme, font: string, weights: readonly number[], assetOrigin: string): string[] {
  const custom = theme.fonts.custom.find((f) => f.id === font.trim());
  // The same test as `fontFamily`: a built-in key wins over a custom font with that id.
  const css = fontFamily(font, theme.fonts.custom);
  const family = primaryFamily(css);
  if (!family) return [];
  const uploaded = custom && safeFamily(custom.family) === family ? fontFileUrl(custom.path) : null;
  if (uploaded) return [uploaded];
  return weights.flatMap((weight) => {
    const face = faceFor(family, weight);
    return face ? [fontFileHref(face.file, assetOrigin)] : [];
  });
}

const preloads = (hrefs: readonly string[]): FontPreload[] => [...new Set(hrefs)].map((href) => {
  const type = MIME[extension(href)];
  return type ? { href, type } : { href };
});

/** The files a page's own first screen needs besides: its text at weights other pages do not start with. */
export function textFonts(theme: Theme, weights: readonly number[], assetOrigin = ''): FontPreload[] {
  return preloads(filesOf(theme, named(theme.fonts.text) ?? named(theme.fonts.body) ?? DEFAULT_FONT, weights, assetOrigin));
}

/** The files of a text the organizer gave its own font: the rules. Without one, the text font. */
export function rulesFonts(theme: Theme, weights: readonly number[], assetOrigin = ''): FontPreload[] {
  const font = named(theme.fonts.rulesContent);
  return font ? preloads(filesOf(theme, font, weights, assetOrigin)) : textFonts(theme, weights, assetOrigin);
}

/**
 * `assetOrigin`: the origin /_next is served from, when it is not the page's own; the style sheet
 * that names the fonts comes from there, and its relative addresses with it.
 */
export function firstScreen(theme: Theme, assetOrigin = ''): FirstScreen {
  const body = named(theme.fonts.text) ?? named(theme.fonts.body);
  const header = named(theme.fonts.header);
  const hrefs = [
    ...filesOf(theme, body ?? DEFAULT_FONT, TEXT_WEIGHTS, assetOrigin),
    ...filesOf(theme, header ?? body ?? DEFAULT_FONT, TITLE_WEIGHTS, assetOrigin),
    // The navbar has its own font only when the theme gives text none (theme-style's text rule wins).
    ...(body ? [] : filesOf(theme, named(theme.fonts.navbar) ?? 'logik', [500], assetOrigin)),
  ];
  const google = googleFontUrls(theme).length > 0;
  return {
    fonts: preloads(hrefs),
    preconnect: google ? [{ href: 'https://fonts.googleapis.com', cors: false }, { href: 'https://fonts.gstatic.com', cors: true }] : [],
  };
}
