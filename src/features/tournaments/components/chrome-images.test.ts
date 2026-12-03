import { describe, expect, it, vi } from 'vitest';
import { chromeImages } from './chrome-images';

// Read when the module loads, as a build inlines it.
vi.hoisted(() => { process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = 'b.appspot.com'; });

const STORAGE = 'https://firebasestorage.googleapis.com/v0/b/b.appspot.com/o/';
const background = (imageUrl: string | undefined, size?: string) => chromeImages({ background: { imageUrl, size }, logos: {} }).background;
const logo = (inline: string) => chromeImages({ background: {}, logos: { inline } }).inlineLogo;

describe('chromeImages', () => {
  it('offers an uploaded background in a preview and three widths, and keeps the original', () => {
    const src = `${STORAGE}bg%2Fa.png?alt=media&token=t`;
    const b = background(src);
    expect(b?.src).toBe(src);
    expect(b?.fit).toBe('cover');
    expect(b?.srcSet?.split(', ').map((c) => c.split(' ')[1])).toEqual(['1200w', '2048w', '3840w']);
    expect(b?.preview).toBe(`/_next/image?url=${encodeURIComponent(src)}&w=640&q=60`);
  });

  it('shows an image from elsewhere, an SVG, an animation or a broken address as it is', () => {
    for (const src of [
      'https://firebasestorage.googleapis.com/v0/b/other.appspot.com/o/a.png', 'https://elsewhere.example/a.png', 'http://firebasestorage.googleapis.com/a.png', '/local/a.png', 'not an address',
      `${STORAGE}bg%2Fa.svg?alt=media`, `${STORAGE}bg%2FA.GIF?alt=media`, `${STORAGE}bg%E0%A4%A.png`, 'https://firebasestorage.googleapis.com.evil.example/a.png',
    ]) expect(background(src), src).toEqual({ src, fit: 'cover' });
  });

  it('keeps an image shown at its own size as a CSS background, unresized', () => {
    expect(background(`${STORAGE}a.png`, 'auto')).toEqual({ src: `${STORAGE}a.png`, fit: null, preload: `${STORAGE}a.png` });
    for (const src of ['javascript:alert(1)', '//x.example/a.png', 'http://x.example/a.png', 'https://x.example/a" onload="x']) {
      expect(background(src, 'auto')).toEqual({ src, fit: null });
    }
    expect(background(`${STORAGE}a.png`, 'contain')?.fit).toBe('contain');
  });

  it('has nothing to show for a theme without images', () => {
    expect(chromeImages({ background: {}, logos: {} })).toEqual({ background: null, inlineLogo: null, organizerLogo: null });
    expect(background('  ')).toBeNull();
  });

  it('offers a logo at the size the navbar shows it, for normal and dense screens', () => {
    expect(logo(`${STORAGE}l.png`)?.srcSet?.split(', ').map((c) => c.split(' ')[1])).toEqual(['1x', '2x']);
    expect(logo('https://elsewhere.example/l.png')).toEqual({ src: 'https://elsewhere.example/l.png' });
  });
});
