// The preview image of a tournament's pages (the tournament layout's opengraph-image): its logo on
// its own background, 1200 × 630. No text is drawn when there is a logo, so no font is needed for
// any writing system. A theme the image renderer cannot draw (an unusual gradient or colour) falls
// back to a plain dark background, and a logo that cannot be fetched quickly is left out: the
// image always answers, because every page's `og:image` points at it.

import { ImageResponse } from 'next/og';
import type { Theme } from '@/platform/db/schema/json';

export const TOURNAMENT_IMAGE_SIZE = { width: 1200, height: 630 };
const FALLBACK_BACKGROUND = '#111114';

/** The logo as a data address, or null when it cannot be fetched quickly. */
export async function logoData(url: string | undefined): Promise<string | null> {
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !/^image\/(png|jpeg|gif|webp|svg\+xml)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

interface Drawing {
  name: string;
  logo: string | null;
  background: string;
  gradient?: string;
  text: string;
}

/** The PNG, rendered now so that a failure surfaces here and not halfway through the response. */
async function render(d: Drawing): Promise<ArrayBuffer> {
  const image = new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          backgroundColor: d.background, ...(d.gradient ? { backgroundImage: d.gradient } : {}),
        }}
      >
        {d.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.logo} alt="" style={{ maxWidth: 960, maxHeight: 500, objectFit: 'contain' }} />
        ) : (
          <div style={{ display: 'flex', color: d.text, fontSize: 80, padding: 80, textAlign: 'center' }}>{d.name}</div>
        )}
      </div>
    ),
    TOURNAMENT_IMAGE_SIZE,
  );
  return image.arrayBuffer();
}

export async function tournamentImage(name: string, theme: Theme, logo: string | null): Promise<Response> {
  const c = theme.colors;
  const themed: Drawing = {
    name, logo, background: c.background.trim() || FALLBACK_BACKGROUND, gradient: c.backgroundGradient?.trim() || undefined, text: c.text.trim() || '#ffffff',
  };
  let body: ArrayBuffer;
  try {
    body = await render(themed);
  } catch {
    // Without the logo too: a logo the renderer refuses (a malformed SVG) must not fail the image.
    body = await render({ name, logo: null, background: FALLBACK_BACKGROUND, text: '#ffffff' });
  }
  return new Response(body, { headers: { 'content-type': 'image/png' } });
}
