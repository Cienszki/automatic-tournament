import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResizedImage } from './resized-image';

const img = () => screen.getByAltText('logo') as HTMLImageElement;

describe('ResizedImage', () => {
  it('offers the smaller copies, then the original when one cannot be loaded, then tells the caller', () => {
    const onError = vi.fn();
    render(<ResizedImage source={{ src: 'https://x.example/a.png', srcSet: '/small 1x, /big 2x' }} sizes="10px" alt="logo" onError={onError} />);
    expect(img().getAttribute('srcset')).toBe('/small 1x, /big 2x');
    expect(img().getAttribute('sizes')).toBe('10px');
    fireEvent.error(img());
    expect(img().getAttribute('srcset')).toBeNull();
    expect(img().getAttribute('src')).toBe('https://x.example/a.png');
    expect(onError).not.toHaveBeenCalled();
    fireEvent.error(img());
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('notices a copy that failed before the page’s script ran', () => {
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    const width = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
    render(<ResizedImage source={{ src: 'https://x.example/a.png', srcSet: '/small 1x' }} alt="logo" />);
    expect(img().getAttribute('srcset')).toBeNull();
    complete.mockRestore();
    width.mockRestore();
  });

  it('tries the copies again when the image changes', () => {
    const { rerender } = render(<ResizedImage source={{ src: 'https://x.example/a.png', srcSet: '/a 1x' }} alt="logo" />);
    fireEvent.error(img());
    rerender(<ResizedImage source={{ src: 'https://x.example/b.png', srcSet: '/b 1x' }} alt="logo" />);
    expect(img().getAttribute('srcset')).toBe('/b 1x');
  });
});
