'use client';

import { useState, type CSSProperties } from 'react';
import { ResizedImage } from '@/ui/resized-image';

/** A player's round picture, or the first character of the name when there is none or it does not load. */
export function Avatar({ name, src, size }: { name: string; src: string | null; size: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className="wy-avatar" aria-hidden style={{ '--size': `${size}px` } as CSSProperties}>
      {src && failed !== src ? <ResizedImage source={{ src }} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailed(src)} /> : [...name.trim()][0] ?? '?'}
    </span>
  );
}
