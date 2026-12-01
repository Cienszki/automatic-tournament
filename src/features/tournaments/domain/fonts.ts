// The fonts a theme names, as CSS. A theme stores a font as a key ("local-oxanium-extrabold",
// "logik", the id of one of its custom fonts) or as a CSS value already ("var(--font-geist-sans)").
// This turns either into a `font-family` value. The families of the `local-*` keys are declared
// with @font-face in src/app/globals.css (files in public/fonts) and the `var(--font-*)` ones by
// next/font in src/app/fonts.ts; a browser downloads a file only when text uses its family.
// Pure: no React, no database. src/lib/dynamic-fonts.ts re-exports these for the old pages.

/** One of the theme's own fonts (`theme.fonts.custom`). */
export interface CustomFont {
  id: string;
  family: string;
  type: 'google' | 'local';
  variants: string[];
  path?: string;
}

/** Oxanium (public/fonts/oxanium), offered as built-in fonts in the admin font pickers. */
export const OXANIUM_FONT_OPTIONS = [
  { id: 'local-oxanium', label: 'Oxanium (automatyczna grubość)', family: 'Oxanium' },
  { id: 'local-oxanium-extralight', label: 'Oxanium ExtraLight', family: 'Oxanium ExtraLight' },
  { id: 'local-oxanium-light', label: 'Oxanium Light', family: 'Oxanium Light' },
  { id: 'local-oxanium-regular', label: 'Oxanium Regular', family: 'Oxanium Regular' },
  { id: 'local-oxanium-medium', label: 'Oxanium Medium', family: 'Oxanium Medium' },
  { id: 'local-oxanium-semibold', label: 'Oxanium SemiBold', family: 'Oxanium SemiBold' },
  { id: 'local-oxanium-bold', label: 'Oxanium Bold', family: 'Oxanium Bold' },
  { id: 'local-oxanium-extrabold', label: 'Oxanium ExtraBold', family: 'Oxanium ExtraBold' },
] as const;

export const BUILT_IN_LOCAL_FONT_IDS: ReadonlySet<string> = new Set(OXANIUM_FONT_OPTIONS.map((option) => option.id));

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
  'local-logik': "'Logik', sans-serif",
  'local-logik-2': "'Logik 2', sans-serif",
  'local-logik-3': "'Logik 3', sans-serif",
  'local-logik-4': "'Logik 4', sans-serif",
  'local-logik-6': "'Logik 6', sans-serif",
  'local-logik-extended-6': "'Logik Extended 6', sans-serif",
  'local-logik-extended-7': "'Logik Extended 7', sans-serif",
  'local-logik-extended-8': "'Logik Extended 8', sans-serif",
  'local-logik-extended-9': "'Logik Extended 9', sans-serif",
  'local-logik-extended-bold': "'Logik Extended Bold', sans-serif",
  'local-logik-wide-black': "'Logik Wide Black', sans-serif",
  'local-mitchell': "'Mitchell', cursive",
  'local-neonderthaw': "'Neonderthaw', cursive",
  ...Object.fromEntries(OXANIUM_FONT_OPTIONS.map((option) => [option.id, `'${option.family}', sans-serif`])),
  'local-space-mono': "'Space Mono', monospace",
  'local-tilt-neon': "'Tilt Neon', sans-serif",
};

const FALLBACK = 'var(--font-geist-sans)';
/** A font that is CSS already: one of the site's next/font variables. */
const CSS_VARIABLE = /^var\(--font-[a-z0-9-]+\)$/i;
/** A family name an organizer typed: letters of any script, digits, spaces, hyphens, underscores. */
const FAMILY_NAME = /^[\p{L}\p{N} _-]{1,80}$/u;

/** A custom font's family, or null when the name could break out of the CSS it goes into. */
export const safeFamily = (family: string): string | null => {
  const name = family.trim();
  return FAMILY_NAME.test(name) ? name : null;
};

/**
 * The `font-family` value for a theme's font: a built-in key, one of the theme's custom fonts by
 * id, or a `var(--font-*)` value; anything else is the site's default sans-serif.
 */
export function fontFamily(font: string, customFonts: readonly Pick<CustomFont, 'id' | 'family'>[] = []): string {
  const key = font.trim();
  if (BUILT_IN[key]) return BUILT_IN[key];
  const custom = customFonts.find((f) => f.id === key);
  const family = custom ? safeFamily(custom.family) : null;
  if (family) return `'${family}', ${FALLBACK}, sans-serif`;
  return CSS_VARIABLE.test(key) ? key : FALLBACK;
}
