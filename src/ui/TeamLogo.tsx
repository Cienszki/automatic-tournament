'use client';

// A team's logo, or its letters (the tag's, else the initials) when there is no logo or it does not
// load. The caller gives the box its size; the logo fills it, and the letters take their size from it.
// The logo is a small copy of the upload, asked for only near the window and after everything the
// first screen needs (fonts, styles, background). One the browser has already is drawn at once, and one
// that was missing is not asked for again (logo-state.ts).

import { lettersOf, shortName } from '@/platform/text';
import { teamLogoSource } from './image-copies';
import { markLogo, useLogoState } from './logo-state';
import { ResizedImage } from './resized-image';

export interface LogoTeam { name: string; tag: string | null; logoUrl: string | null }

interface TeamLogoProps {
  /** Nothing: a team nobody knows, "?". */
  team: LogoTeam | null | undefined;
  /** The letters' width in the font they stand in, where the caller has measured it; else a capital's usual width. */
  em?: number;
}

const CAPITAL = 0.8;

export function TeamLogo({ team, em }: TeamLogoProps) {
  const src = team?.logoUrl;
  const state = useLogoState(src);
  if (!src || state === 'missing') {
    const letters = team ? lettersOf(shortName(team.name, team.tag)) : '?';
    return (
      <span aria-hidden className="grid h-full w-full place-items-center overflow-hidden bg-[var(--site-wash)] font-bold leading-none text-[var(--site-muted)] [container-type:inline-size]">
        <span style={{ fontSize: `min(max(8px, 34cqw), ${(94 / (em ?? letters.length * CAPITAL)).toFixed(1)}cqw)` }}>{letters}</span>
      </span>
    );
  }
  return (
    // The name stands next to the logo, so the picture has no text.
    <ResizedImage
      source={teamLogoSource(src)}
      alt=""
      width={96}
      height={96}
      loading={state === 'loaded' ? 'eager' : 'lazy'}
      decoding={state === 'loaded' ? 'sync' : 'async'}
      fetchPriority="low"
      onLoad={() => markLogo(src, 'loaded')}
      onError={() => markLogo(src, 'missing')}
      className="h-full w-full object-contain"
    />
  );
}
