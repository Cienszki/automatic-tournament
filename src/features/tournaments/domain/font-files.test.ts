import { describe, expect, it } from 'vitest';
import { FONT_FAMILIES, FONT_VARIABLES, FONT_VERSION, faceFor, familyStack, fontFileHref } from './font-files';

const file = (family: string, weight: number) => faceFor(family, weight)?.file;

describe('font files', () => {
  it('picks the file of the weight, as the browser does', () => {
    expect(file('Oxanium', 400)).toBe('oxanium/Oxanium-Regular.woff2');
    expect(file('Oxanium', 500)).toBe('oxanium/Oxanium-Medium.woff2');
    expect(file('Oxanium', 900)).toBe('oxanium/Oxanium-ExtraBold.woff2');
    expect(file('Oxanium', 100)).toBe('oxanium/Oxanium-ExtraLight.woff2');
    expect(file('Oxanium Light', 900)).toBe('oxanium/Oxanium-Light.woff2');
    expect(file('Logik', 500)).toBe('logik/logik-extended-10.woff2');
    expect(file('Logik', 600)).toBe('logik/Logik-ExtendedBold.woff2');
    expect(file('Logik', 800)).toBe('logik/Logik-WideBlack.woff2');
    expect(file('Logik Extended Bold', 400)).toBe('logik/Logik-ExtendedBold.woff2');
    expect(file('Space Mono', 500)).toBe('space-mono/SpaceMono-Regular.woff2');
  });

  it('gives the Latin part of a font that is split by character', () => {
    expect(file('GeistSans', 400)).toBe('geist/Geist-Variable-latin.woff2');
    expect(file('GeistSans', 900)).toBe('geist/Geist-Variable-latin.woff2');
  });

  it('knows no file of a family that is not the site’s', () => {
    expect(faceFor('Montserrat', 400)).toBeNull();
    expect(familyStack('Montserrat')).toBe("'Montserrat'");
    expect(familyStack('Oxanium')).toBe("'Oxanium', 'Oxanium Fallback'");
  });

  it('gives every file an address with a version, on the asset origin when there is one', () => {
    expect(fontFileHref('a/b.woff2')).toBe(`/fonts/a/b.woff2?v=${FONT_VERSION}`);
    expect(fontFileHref('a/b.woff2', 'https://assets.example')).toBe(`https://assets.example/fonts/a/b.woff2?v=${FONT_VERSION}`);
  });

  it('names each family once and points every variable at one', () => {
    const names = FONT_FAMILIES.map((f) => f.family.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const family of Object.values(FONT_VARIABLES)) expect(FONT_FAMILIES.map((f) => f.family)).toContain(family);
  });
});
