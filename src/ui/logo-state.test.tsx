import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
// Read when the module loads, as a build inlines it.
vi.hoisted(() => { process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = 'b.appspot.com'; });

import { forgetMissing, markLogo, warmLogos } from './logo-state';
import { TeamLogo } from './TeamLogo';

const logo = (name: string) => `https://firebasestorage.googleapis.com/v0/b/b.appspot.com/o/${name}.png?alt=media`;
const show = (src: string) => render(<TeamLogo team={{ name: 'Statek', tag: 'STA', logoUrl: src }} />).container;

describe('what the browser knows of a logo', () => {
  /** Every address asked for, and which of them exist. */
  const asked: string[] = [];
  let exists = (_: string) => true;
  beforeEach(() => {
    asked.length = 0;
    vi.stubGlobal('Image', class {
      onload?: () => void; onerror?: () => void;
      removeAttribute() { /* the copy is dropped */ }
      private ask(v: string) { asked.push(v); setTimeout(() => (exists(v) ? this.onload : this.onerror)?.()); }
      set srcset(v: string) { this.ask(v); }
      set src(v: string) { this.ask(v); }
    });
  });

  it('draws the letters at once, in every place, after a logo was missing once', () => {
    const src = logo('gone');
    const first = show(src);
    expect(first.querySelector('img')).not.toBeNull();
    act(() => markLogo(src, 'missing'));
    expect(first).toHaveTextContent('STA');
    expect(show(src).querySelector('img')).toBeNull();
    // The server's page knows nothing, so the browser starts from the same picture.
    expect(renderToString(<TeamLogo team={{ name: 'Statek', tag: 'STA', logoUrl: src }} />)).toContain('<img');
    act(() => forgetMissing());
    expect(show(src).querySelector('img')).not.toBeNull();
  });

  it('draws a loaded logo in the same frame, without waiting for the window to come near', () => {
    const src = logo('here');
    markLogo(src, 'loaded');
    const img = show(src).querySelector('img')!;
    expect([img.getAttribute('loading'), img.getAttribute('decoding')]).toEqual(['eager', 'sync']);
  });

  it('loads our own logos once each, and tries the original where the copy is refused', async () => {
    exists = (v) => !v.includes('none');
    const own = [logo('one'), logo('one'), logo('none')];
    await act(() => warmLogos([...own, 'https://elsewhere.example/a.png']));
    const once = asked.length;
    expect(asked.some((v) => v.includes('elsewhere'))).toBe(false);
    expect(asked.filter((v) => v.includes('one') && !v.includes('none'))).toHaveLength(1);
    expect(asked.filter((v) => v.includes('none'))).toHaveLength(2);
    expect(show(logo('none')).querySelector('img')).toBeNull();
    await act(() => warmLogos(own));
    expect(asked).toHaveLength(once);
  });
});
