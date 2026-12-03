// The fonts a theme names, as CSS. A theme stores a font as a key ("local-oxanium-extrabold",
// "logik", the id of one of its custom fonts) or as a CSS value already ("var(--font-geist-sans)").
// This turns either into a `font-family` value. The families and the `var(--font-*)` variables are
// declared in src/app/fonts.css (files in public/fonts, table in ./font-files); a browser downloads
// a file only when text uses its family.
// Pure: no React, no database. src/lib/dynamic-fonts.ts re-exports these for the old pages.

import { FONT_VARIABLES, familyStack } from './font-files';

/** One of the theme's own fonts (`theme.fonts.custom`). */
export interface CustomFont {
  id: string;
  family: string;
  type: 'google' | 'local';
  variants: string[];
  path?: string;
}

/**
 * Oxanium (public/fonts/oxanium), built-in fonts of the admin font pickers. "Oxanium" picks the
 * file of each element's weight; the others pin one file whatever the weight.
 */
export const OXANIUM_FONTS = [
  { id: 'local-oxanium', family: 'Oxanium' },
  { id: 'local-oxanium-extralight', family: 'Oxanium ExtraLight' },
  { id: 'local-oxanium-light', family: 'Oxanium Light' },
  { id: 'local-oxanium-regular', family: 'Oxanium Regular' },
  { id: 'local-oxanium-medium', family: 'Oxanium Medium' },
  { id: 'local-oxanium-semibold', family: 'Oxanium SemiBold' },
  { id: 'local-oxanium-bold', family: 'Oxanium Bold' },
  { id: 'local-oxanium-extrabold', family: 'Oxanium ExtraBold' },
] as const;

export const BUILT_IN_LOCAL_FONT_IDS: ReadonlySet<string> = new Set(OXANIUM_FONTS.map((font) => font.id));

/** The site's own fonts by key. Names with spaces or digits are quoted, as CSS needs. */
const BUILT_IN: Readonly<Record<string, string>> = {
  logik: 'var(--font-logik)',
  geist: 'var(--font-geist-sans)',
  inter: 'Inter',
  'logik-extended-bold': 'var(--font-logik-extended-bold)',
  'logik-wide-black': 'var(--font-logik-wide-black)',
  'logik-extended-8': 'var(--font-logik-extended-8)',
  'logik-3': 'var(--font-logik-3)',
  'logik-4': 'var(--font-logik-4)',
  'logik-readable': 'var(--font-logik-4)',
  'local-logik': `${familyStack('Logik')}, sans-serif`,
  'local-logik-2': `${familyStack('Logik 2')}, sans-serif`,
  'local-logik-3': `${familyStack('Logik 3')}, sans-serif`,
  'local-logik-4': `${familyStack('Logik 4')}, sans-serif`,
  'local-logik-6': `${familyStack('Logik 6')}, sans-serif`,
  'local-logik-extended-6': `${familyStack('Logik Extended 6')}, sans-serif`,
  'local-logik-extended-7': `${familyStack('Logik Extended 7')}, sans-serif`,
  'local-logik-extended-8': `${familyStack('Logik Extended 8')}, sans-serif`,
  'local-logik-extended-9': `${familyStack('Logik Extended 9')}, sans-serif`,
  'local-logik-extended-bold': `${familyStack('Logik Extended Bold')}, sans-serif`,
  'local-logik-wide-black': `${familyStack('Logik Wide Black')}, sans-serif`,
  'local-mitchell': `${familyStack('Mitchell')}, cursive`,
  'local-neonderthaw': `${familyStack('Neonderthaw')}, cursive`,
  ...Object.fromEntries(OXANIUM_FONTS.map((font) => [font.id, `${familyStack(font.family)}, sans-serif`])),
  'local-space-mono': `${familyStack('Space Mono')}, monospace`,
  'local-tilt-neon': `${familyStack('Tilt Neon')}, sans-serif`,
};

/** The site's default sans-serif, which text without a font of its own uses too. */
export const DEFAULT_FONT = 'var(--font-geist-sans)';
/** A family name an organizer typed: letters of any script, digits, spaces, hyphens, underscores. */
const FAMILY_NAME = /^[\p{L}\p{N} _-]{1,80}$/u;

/** A custom font's family, or null when the name could break out of the CSS it goes into. */
export const safeFamily = (family: string): string | null => {
  const name = family.trim();
  return FAMILY_NAME.test(name) ? name : null;
};

/**
 * The `font-family` value for a theme's font: a built-in key or one of the theme's custom fonts by
 * id; anything else is the site's default sans-serif. That includes a value that is CSS already
 * (`var(--font-neon-bines)`, as one imported theme has): the old pages turned such values
 * into the default too, so a page looks as it does on the old site. WP-27 decides what a theme
 * may name.
 */
export function fontFamily(font: string, customFonts: readonly Pick<CustomFont, 'id' | 'family'>[] = []): string {
  const key = font.trim();
  if (BUILT_IN[key]) return BUILT_IN[key];
  const custom = customFonts.find((f) => f.id === key);
  const family = custom ? safeFamily(custom.family) : null;
  if (family) return `'${family}', ${DEFAULT_FONT}, sans-serif`;
  return DEFAULT_FONT;
}

/** The first family of a `font-family` value: the one whose file the browser loads. */
export function primaryFamily(css: string): string | null {
  const variable = /^var\((--[\w-]+)\)/.exec(css);
  if (variable) return FONT_VARIABLES[variable[1] as `--${string}`] ?? null;
  return /^'([^']+)'/.exec(css)?.[1] ?? null;
}
