import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TournamentTheme } from '@/types/tournament';
import { TournamentBackground } from './TournamentBackground';

const theme = (extra: Partial<TournamentTheme> = {}) => ({ backgroundPosition: 'center top', ...extra } as TournamentTheme);

describe('TournamentBackground', () => {
  it('draws the preview first at high priority, the sharp image over it later and the overlay on top', () => {
    const { container } = render(
      <TournamentBackground theme={theme({ backgroundBlur: 2, backgroundOverlayOpacity: 50 })} image={{ src: 'https://x.example/a.png', srcSet: '/c 2048w', preview: '/p', fit: 'cover' }} />,
    );
    const [preview, sharp] = [...container.querySelectorAll('img')];
    expect(preview.getAttribute('src')).toBe('/p');
    expect(preview.getAttribute('fetchpriority')).toBe('high');
    expect(sharp.getAttribute('srcset')).toBe('/c 2048w');
    expect(sharp.getAttribute('loading')).toBe('lazy');
    expect(sharp.getAttribute('fetchpriority')).toBeNull();
    expect(sharp.style.objectFit).toBe('cover');
    expect(sharp.style.objectPosition).toBe('center top');
    const [picture, overlay] = [...container.children] as HTMLElement[];
    expect(picture.style.filter).toBe('blur(2px)');
    expect(overlay.style.opacity).toBe('0.5');
  });

  it('loads an image it cannot resize first, and keeps one at its own size as a CSS background', () => {
    const plain = render(<TournamentBackground theme={theme()} image={{ src: 'https://x.example/a.png', fit: 'contain' }} />).container;
    expect(plain.querySelectorAll('img')).toHaveLength(1);
    expect(plain.querySelector('img')?.getAttribute('fetchpriority')).toBe('high');
    expect(plain.querySelector('img')?.getAttribute('loading')).toBeNull();
    const own = render(<TournamentBackground theme={theme({ backgroundSize: 'auto' })} image={{ src: 'https://x.example/a".png', fit: null }} />).container;
    expect(own.querySelector('img')).toBeNull();
    expect((own.firstElementChild as HTMLElement).style.backgroundSize).toBe('auto');
  });

  it('draws nothing, not even the overlay, without an image', () => {
    expect(render(<TournamentBackground theme={theme()} image={null} />).container.innerHTML).toBe('');
  });
});
