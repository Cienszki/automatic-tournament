'use client';

// A team's logo, or the first character of its name when there is no logo or it does not load. The
// caller gives the box its size; the logo fills it.

import Image from 'next/image';
import { useCallback, useState } from 'react';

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
  // A logo that failed before this component hydrated fired its error event to nobody.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailed(src);
  }, [src]);
  if (!src || failed === src) {
    return <span aria-hidden className={`flex h-full w-full items-center justify-center ${fallbackClassName}`}>{initial(name)}</span>;
  }
  return (
    // `unoptimized`: logos come from hosts the image optimizer may not allow, and an unknown host
    // must not fail the page. The name stands next to the logo, so the picture has no text.
    <Image ref={check} src={src} alt="" width={96} height={96} unoptimized onError={() => setFailed(src)} className={`h-full w-full ${className}`} />
  );
}
