'use client';

// A team's logo, or the first character of its name when there is no logo or it does not load. The
// caller gives the box its size; the logo fills it. The logo is a small copy of the upload, asked
// for only near the window and after everything the first screen needs (fonts, styles, background).

import { useState } from 'react';
import { teamLogoSource } from './image-copies';
import { ResizedImage } from './resized-image';

interface TeamLogoProps {
  name: string;
  src: string | null;
  /** Classes of the picture, above all how it fits: `object-cover` or `object-contain`. */
  className?: string;
  /** Classes of the fallback character's box. */
  fallbackClassName?: string;
}

/** The first character a reader sees, also in scripts whose characters take two code units. */
const initial = (name: string) => [...name.trim()][0] ?? '?';

export function TeamLogo({ name, src, className = 'object-contain', fallbackClassName = '' }: TeamLogoProps) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return <span aria-hidden data-failed={src ? '' : undefined} className={`flex h-full w-full items-center justify-center ${fallbackClassName}`}>{initial(name)}</span>;
  }
  return (
    // The name stands next to the logo, so the picture has no text.
    <ResizedImage
      source={teamLogoSource(src)}
      alt=""
      width={96}
      height={96}
      loading="lazy"
      decoding="async"
      fetchPriority="low"
      onError={() => setFailed(src)}
      className={`h-full w-full ${className}`}
    />
  );
}
