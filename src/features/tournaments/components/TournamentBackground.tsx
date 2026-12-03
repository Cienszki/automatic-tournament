'use client';

// The background image of every page of a tournament, with its overlay. The theme's colour or
// gradient is painted underneath and the overlay is there from the first paint. An upload comes in
// two steps: a preview of a few kB, asked for first, which is there when the page is first drawn,
// and the sharp image over it, asked for once the page is laid out. The second only makes
// the same picture sharper, so nothing visibly arrives late, and no script is needed.

import type { TournamentTheme } from '@/types/tournament';
import { ResizedImage } from '@/ui/resized-image';
import type { BackgroundSource } from './chrome-images';

const LAYER = 'fixed inset-0 pointer-events-none z-0';
const FILL = 'absolute inset-0 h-full w-full max-w-none';
/**
 * How wide the sharp image is needed. A phone held upright shows the middle of a landscape image,
 * enlarged to the window's height; 640 px makes every phone's pixel density choose the 2048 px copy.
 */
const SIZES = '(orientation: portrait) 640px, 100vw';

export function TournamentBackground({ theme, image }: { theme: TournamentTheme; image: BackgroundSource | null }) {
  if (!image) return null;
  const position = theme.backgroundPosition || 'center center';
  const filter = theme.backgroundBlur ? `blur(${theme.backgroundBlur}px)` : undefined;
  const fit = image.fit ? { objectFit: image.fit, objectPosition: position } : undefined;
  return (
    <>
      {fit ? (
        <div className={LAYER} style={{ filter }} aria-hidden="true">
          {image.preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.preview} alt="" decoding="sync" fetchPriority="high" className={FILL} style={fit} />
          )}
          <ResizedImage
            source={image}
            sizes={SIZES}
            // Behind a preview: asked for once the page is laid out, so it never slows the first
            // paint, but before the images below the window.
            {...(image.preview ? { loading: 'lazy', decoding: 'async' } : { decoding: 'sync', fetchPriority: 'high' })}
            className={FILL}
            style={fit}
          />
        </div>
      ) : (
        <div
          className={`${LAYER} bg-no-repeat`}
          style={{ backgroundImage: `url(${JSON.stringify(image.src)})`, backgroundSize: theme.backgroundSize || 'cover', backgroundPosition: position, filter }}
          aria-hidden="true"
        />
      )}
      <div
        className={LAYER}
        style={{ backgroundColor: theme.backgroundOverlayColor || 'rgba(0,0,0,0.7)', opacity: (theme.backgroundOverlayOpacity ?? 90) / 100 }}
        aria-hidden="true"
      />
    </>
  );
}
