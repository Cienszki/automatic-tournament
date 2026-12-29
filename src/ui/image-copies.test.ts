import { describe, expect, it, vi } from 'vitest';
import { imageCopies, isResizable, medalSource, teamLogoSource } from './image-copies';

// Read when the module loads, as a build inlines it.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = 'b.appspot.com';
  process.env.NEXT_PUBLIC_UPLOAD_BUCKETS = 'old-site.firebasestorage.app';
});

const STORAGE = 'https://firebasestorage.googleapis.com/v0/b/b.appspot.com/o/';

describe('image copies', () => {
  it('resizes uploads of our buckets, under either of a bucket’s names', () => {
    for (const bucket of ['b.appspot.com', 'b.firebasestorage.app', 'old-site.firebasestorage.app', 'old-site.appspot.com']) {
      expect(isResizable(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/a.png`), bucket).toBe(true);
    }
    for (const bucket of ['someone-else.appspot.com', 'b.appspot.com.evil', 'xb.appspot.com', '']) {
      expect(isResizable(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/a.png`), bucket).toBe(false);
    }
  });

  it('resizes uploads only: not another host, not an SVG or an animation, not a broken address', () => {
    expect(isResizable(`${STORAGE}a%2Fb.png?alt=media&token=t`)).toBe(true);
    for (const src of [
      'https://elsewhere.example/a.png', 'http://firebasestorage.googleapis.com/a.png', '/local/a.png', 'not an address', '',
      `${STORAGE}bg%2Fa.svg?alt=media`, `${STORAGE}bg%2FA.GIF?alt=media`, `${STORAGE}bg%E0%A4%A.png`, 'https://firebasestorage.googleapis.com.evil.example/a.png',
    ]) expect(isResizable(src), src).toBe(false);
  });

  it('lists the widths asked for, small ones too, and no other', () => {
    expect(imageCopies(`${STORAGE}a.png`, [256, 1200, 2048, 5000]).map((c) => c.split(' ')[1])).toEqual(['256w', '1200w', '2048w']);
    expect(imageCopies(`${STORAGE}a.png`, [640], 60)[0]).toMatch(/w=640&q=60 640w$/);
  });

  it('gives a team logo one copy, the same everywhere, and leaves a logo from elsewhere alone', () => {
    expect(teamLogoSource(`${STORAGE}l.png`)).toEqual({ src: `${STORAGE}l.png`, srcSet: `/_next/image?url=${encodeURIComponent(`${STORAGE}l.png`)}&w=256&q=75` });
    expect(teamLogoSource('https://elsewhere.example/l.png')).toEqual({ src: 'https://elsewhere.example/l.png' });
  });

  it('gives a division’s medal a small copy', () => {
    expect(medalSource(`${STORAGE}m.png`)).toEqual({ src: `${STORAGE}m.png`, srcSet: `/_next/image?url=${encodeURIComponent(`${STORAGE}m.png`)}&w=96&q=75` });
    expect(medalSource('/medals/gold.svg')).toEqual({ src: '/medals/gold.svg' });
  });
});
