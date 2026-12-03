// The site's own font files (public/fonts): which file each family and weight is, and where the
// browser finds it. The one place that knows: `scripts/tools/fonts/build.ts` writes the @font-face
// rules and the adjusted fallback fonts of src/app/fonts.css from this table, and the tournament
// layout preloads the files a theme uses on the first screen (./first-screen). A preload only
// works when its address is exactly the one in the rule, so both take it from `fontFileHref`.
// Pure: no React, no database.

export interface FontFace {
  /** The `font-weight` descriptor: one weight, or a range for a variable or pinned file. */
  weight: string;
  /** The file under public/fonts. */
  file: string;
  /** The file holds only some of the family's characters, and a browser loads it only for those. */
  part?: 'main' | 'rest';
}

export interface FontFamily {
  family: string;
  /** What the browser falls back to while the file loads, adjusted to the same size. */
  fallback: 'sans' | 'mono';
  faces: readonly FontFace[];
}

/** Bump when a file's content changes: the files are cached for a year (next.config.mjs). */
export const FONT_VERSION = 3;

/**
 * How text shows while its file is on the way (the measurements are in docs/overhaul/spikes/WP-09a.md).
 * The site's own files are small and the first screen's are preloaded, so they are there at the
 * first paint or a moment after it: `block` leaves that moment blank, at most 3 seconds, instead of
 * drawing the text in another font first. An uploaded or Google font can be any size and comes from
 * another host: `fallback` hides its text for at most 100 ms.
 */
export const FONT_DISPLAY = 'block';
export const FOREIGN_FONT_DISPLAY = 'fallback';

const one = (family: string, weight: string, file: string): FontFamily => ({ family, fallback: 'sans', faces: [{ weight, file }] });

const OXANIUM_WEIGHTS = [
  ['200', 'ExtraLight'], ['300', 'Light'], ['400', 'Regular'], ['500', 'Medium'], ['600', 'SemiBold'], ['700', 'Bold'], ['800', 'ExtraBold'],
] as const;

export const FONT_FAMILIES: readonly FontFamily[] = [
  {
    // The default sans-serif. Split in two, so that Latin text does not wait for the Cyrillic letters.
    family: 'GeistSans',
    fallback: 'sans',
    faces: [
      { weight: '100 900', file: 'geist/Geist-Variable-latin.woff2', part: 'main' },
      { weight: '100 900', file: 'geist/Geist-Variable-other.woff2', part: 'rest' },
    ],
  },
  {
    family: 'Logik',
    fallback: 'sans',
    faces: [
      // Logik Extended Thin. The old rules declared ten files for this weight, and the last one wins.
      { weight: '400', file: 'logik/logik-extended-10.woff2' },
      { weight: '700', file: 'logik/Logik-ExtendedBold.woff2' },
      { weight: '900', file: 'logik/Logik-WideBlack.woff2' },
    ],
  },
  one('Logik 2', '400', 'logik/logik-2.woff2'),
  one('Logik 3', '400', 'logik/logik-3.woff2'),
  one('Logik 4', '400', 'logik/logik-4.woff2'),
  one('Logik 6', '400', 'logik/logik-6.woff2'),
  one('Logik Extended 6', '400', 'logik/logik-extended-6.woff2'),
  one('Logik Extended 7', '400', 'logik/logik-extended-7.woff2'),
  one('Logik Extended 8', '400', 'logik/logik-extended-8.woff2'),
  one('Logik Extended 9', '400', 'logik/logik-extended-9.woff2'),
  one('Logik Extended Bold', '700', 'logik/Logik-ExtendedBold.woff2'),
  one('Logik Wide Black', '900', 'logik/Logik-WideBlack.woff2'),
  // The same two files as --font-logik-extended-bold and --font-logik-wide-black name them: at
  // weight 400, so bold text on them is emboldened further by the browser, as it always was.
  one('Logik Site Extended Bold', '400', 'logik/Logik-ExtendedBold.woff2'),
  one('Logik Site Wide Black', '400', 'logik/Logik-WideBlack.woff2'),
  {
    family: 'Space Mono',
    fallback: 'mono',
    faces: [
      { weight: '400', file: 'space-mono/SpaceMono-Regular.woff2' },
      { weight: '700', file: 'space-mono/SpaceMono-Bold.woff2' },
    ],
  },
  one('Neonderthaw', '400', 'neonderthaw/Neonderthaw-Regular.woff2'),
  one('Tilt Neon', '400', 'tilt-neon/TiltNeon-Regular-VariableFont_XROT,YROT.woff2'),
  // A demo for personal use, so it is kept as it came and not converted (docs/overhaul/spikes/WP-09a.md).
  one('Mitchell', '400', 'mitchell/Mitchell.otf'),
  {
    family: 'Oxanium',
    fallback: 'sans',
    faces: OXANIUM_WEIGHTS.map(([weight, name]) => ({ weight, file: `oxanium/Oxanium-${name}.woff2` })),
  },
  // Oxanium pinned to one file each (admin options "Oxanium Light" etc.). The 100-900 range makes
  // the file serve every weight, so a bold heading keeps it instead of the browser faking a heavier one.
  ...OXANIUM_WEIGHTS.map(([, name]) => one(`Oxanium ${name}`, '100 900', `oxanium/Oxanium-${name}.woff2`)),
];

/** The site's font variables, which Tailwind's font classes, the navbar and the themes use. */
export const FONT_VARIABLES: Readonly<Record<`--${string}`, string>> = {
  '--font-geist-sans': 'GeistSans',
  '--font-logik': 'Logik',
  '--font-logik-extended-bold': 'Logik Site Extended Bold',
  '--font-logik-wide-black': 'Logik Site Wide Black',
  '--font-logik-extended-8': 'Logik Extended 8',
  '--font-logik-3': 'Logik 3',
  '--font-logik-4': 'Logik 4',
};

const BY_NAME = new Map(FONT_FAMILIES.map((f) => [f.family, f]));

/** The name of a family's size-adjusted fallback, declared in src/app/fonts.css. */
export const fallbackName = (family: string): string => `${family} Fallback`;

/** A site family with its fallback, as the start of a `font-family` value; any other name is only quoted. */
export const familyStack = (family: string): string =>
  (BY_NAME.has(family) ? `'${family}', '${fallbackName(family)}'` : `'${family}'`);

export const fontFormat = (file: string): 'woff2' | 'opentype' => (file.endsWith('.woff2') ? 'woff2' : 'opentype');

/** Where the browser loads a file from; `origin` when /_next (and so the style sheet) is served from another one. */
export const fontFileHref = (file: string, origin = ''): string => `${origin}/fonts/${file}?v=${FONT_VERSION}`;

const range = (face: FontFace): [number, number] => {
  const [from, to = from] = face.weight.split(' ').map(Number);
  return [from, to];
};

/**
 * The face the browser picks for a weight (CSS Fonts 4, font matching): the face whose range holds
 * it; for 400 to 500 the next heavier up to 500, then lighter, then heavier; below that lighter
 * first, above it heavier first.
 */
export function faceFor(family: string, weight: number): FontFace | null {
  const faces = BY_NAME.get(family)?.faces ?? [];
  const inside = faces.find((f) => range(f)[0] <= weight && weight <= range(f)[1]);
  if (inside) return inside;
  const heavier = faces.filter((f) => range(f)[0] > weight).sort((a, b) => range(a)[0] - range(b)[0]);
  const lighter = faces.filter((f) => range(f)[1] < weight).sort((a, b) => range(b)[1] - range(a)[1]);
  const near = weight >= 400 && weight <= 500 ? heavier.filter((f) => range(f)[0] <= 500) : [];
  const order = weight > 500 ? [...heavier, ...lighter] : [...near, ...lighter, ...heavier];
  return order[0] ?? null;
}
