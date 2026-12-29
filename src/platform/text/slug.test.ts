import { describe, expect, it } from 'vitest';
import { slugify, uniqueSlug } from './slug';

describe('text in an address', () => {
  it('keeps a-z and digits, and takes the marks off Polish letters', () => {
    expect(slugify('Żółta Łódź Śpi 2')).toBe('zolta-lodz-spi-2');
    expect(slugify('  --Psy & "Koty"!  ')).toBe('psy-koty');
    expect(slugify('Straße Æther')).toBe('strasse-aether');
    expect(slugify('🔥🔥')).toBe('');
  });
  it('numbers a second one from -2, past those that are taken', () => {
    const taken = new Set(['a', 'a-2']);
    expect([uniqueSlug('b', taken), uniqueSlug('a', taken), uniqueSlug('a', taken)]).toEqual(['b', 'a-3', 'a-4']);
  });
});
