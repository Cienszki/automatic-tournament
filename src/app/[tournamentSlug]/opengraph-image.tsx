// The preview image every page of a tournament shows when its link is shared: the tournament's own
// logo on its own background (ADR-08). Made once per tournament on first request and cached like a
// page, until the tournament's data changes. No text is drawn when there is a logo, so no font is
// needed for any writing system; a tournament without a logo gets its name in the default font.

import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';
import { loadShell } from './load-shell';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

/** The logo as a data address, or null when it cannot be fetched quickly: the image then has none. */
async function logoData(url: string | undefined): Promise<string | null> {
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

type Props = { params: Promise<{ tournamentSlug: string }> };

export default async function OpenGraphImage({ params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  const { colors, logos } = shell.theme;
  const logo = await logoData(logos.main);
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          backgroundColor: colors.background.trim(), backgroundImage: colors.backgroundGradient?.trim() || undefined,
        }}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" style={{ maxWidth: 960, maxHeight: 500, objectFit: 'contain' }} />
        ) : (
          <div style={{ display: 'flex', color: colors.text.trim(), fontSize: 80, padding: 80, textAlign: 'center' }}>{shell.name}</div>
        )}
      </div>
    ),
    size,
  );
}
