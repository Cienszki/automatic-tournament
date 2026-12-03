// A tournament's whole theme as one style sheet, rendered by the server into the tournament
// layout's HTML (ADR-08): the CSS variables, the page background, the fonts of headings, text and
// rules, and @font-face rules for fonts an organizer uploaded. It replaces what the old client
// code applied after the page loaded (TournamentContext's variables on <html>, the layout's
// `data-tournament` background, ThemeFontApplier, DynamicFontLoader), so the first paint already
// has the tournament's look and no script runs for it. Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { FOREIGN_FONT_DISPLAY } from './font-files';
import { fontFamily, safeFamily, type CustomFont } from './fonts';
import { themeCssVariables } from './theme';

export interface ThemeStyle {
  /** The style sheet's text, safe to put inside a <style> element. */
  css: string;
  /** Google Fonts style sheets for the custom fonts a role of the theme uses. */
  googleFontUrls: string[];
}

const declarations = (vars: Record<string, string>) => Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');

// The selectors the old ThemeFontApplier gave each font role, kept so that pages look the same.
const HEADER = 'h1,h2,h3,h4,h5,h6,.font-heading,*[class*="font-logik"],*[class*="font-neon"],*[class*="font-space"]';
const HEADER_INHERIT = [
  'h1 span,h2 span,h3 span,h4 span,h5 span,h6 span,.font-heading span',
  'h1 a,h2 a,h3 a,h4 a,h5 a,h6 a,.font-heading a',
  '[class*="font-logik"] span,[class*="font-neon"] span,[class*="font-space"] span',
  '[class*="font-logik"] a,[class*="font-neon"] a,[class*="font-space"] a',
].join(',');
const BODY = 'body,body p,body span,.font-body,.font-text,*[class*="font-body"]';
const READABLE = 'article,article p,.prose,.prose p,.font-readable,.content-text,.font-logik-readable,.player-name,'
  + '.player-nickname,p.font-readable,div.font-readable,*[class*="font-readable"]';
const RULES = '.font-rules-content,p.font-rules-content,*[class*="font-rules-content"]';

/** The CSS a font role adds, or nothing when the theme leaves the role empty. */
function fontRules(theme: Theme): string[] {
  const custom = theme.fonts.custom;
  const family = (font: string | undefined) => (font?.trim() ? fontFamily(font, custom) : null);
  const header = family(theme.fonts.header);
  const body = family(theme.fonts.text) ?? family(theme.fonts.body);
  const readable = family(theme.fonts.readable);
  const rules = family(theme.fonts.rulesContent);
  const out: string[] = [];
  if (header) out.push(`${HEADER}{font-family:${header}!important}`);
  if (body) out.push(`${BODY}{font-family:${body}!important}`);
  // Text inside a heading keeps the heading's font instead of taking the body rule above.
  if (header) out.push(`${HEADER_INHERIT}{font-family:inherit!important}`);
  if (readable) out.push(`${READABLE}{font-family:${readable}!important}`);
  if (rules) out.push(`${RULES}{font-family:${rules}!important}`);
  return out;
}

/** An uploaded font file's address, or null when it is not a plain https address. */
export function fontFileUrl(path: string | undefined): string | null {
  if (!path || !/^https:\/\//.test(path) || /["'()\\\s<>]/.test(path)) return null;
  try {
    return new URL(path).href;
  } catch {
    return null;
  }
}

const FORMATS: Record<string, string> = { woff2: 'woff2', woff: 'woff', otf: 'opentype', ttf: 'truetype' };

/** @font-face for each uploaded font, and the `.font-<name>` class every custom font had. */
function customFontRules(custom: readonly CustomFont[]): string[] {
  const out: string[] = [];
  for (const font of custom) {
    const family = safeFamily(font.family);
    if (!family) continue;
    const url = fontFileUrl(font.path);
    if (url) {
      const ext = new URL(url).pathname.split('.').pop()?.toLowerCase() ?? '';
      out.push(`@font-face{font-family:'${family}';src:url("${url}") format('${FORMATS[ext] ?? 'truetype'}');font-display:${FOREIGN_FONT_DISPLAY}}`);
    }
    out.push(`.font-${family.toLowerCase().replace(/\s+/g, '-')}{font-family:'${family}',var(--font-geist-sans),sans-serif}`);
  }
  return out;
}

/** Google fonts that a role of the theme uses; an unused one would cost a request for nothing. */
export function googleFontUrls(theme: Theme): string[] {
  const f = theme.fonts;
  const used = new Set([f.header, f.body, f.text, f.readable, f.rulesContent, f.navbar].map((x) => x?.trim()).filter(Boolean));
  return f.custom
    .filter((font) => font.type === 'google' && used.has(font.id) && safeFamily(font.family))
    .map((font) => {
      const weights = font.variants.filter((v) => /^\d{3}$/.test(v));
      const family = font.family.trim().replace(/ /g, '+');
      return `https://fonts.googleapis.com/css2?family=${encodeURI(family)}:wght@${(weights.length ? weights : ['400']).join(';')}&display=${FOREIGN_FONT_DISPLAY}`;
    });
}

export function themeStyle(theme: Theme): ThemeStyle {
  const css = [
    `:root{${declarations(themeCssVariables(theme))}}`,
    // The page behind everything is the tournament's (the old `html[data-tournament]` rule).
    'html{background:var(--tournament-bg-gradient,var(--tournament-background,hsl(var(--background))))}',
    'html body{background:transparent}',
    ...customFontRules(theme.fonts.custom),
    ...fontRules(theme),
  ].join('\n');
  // Nothing an organizer typed may close the <style> element.
  return { css: css.replace(/<\/?style/gi, ''), googleFontUrls: googleFontUrls(theme) };
}
