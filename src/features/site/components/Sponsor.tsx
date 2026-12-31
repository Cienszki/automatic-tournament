'use client';

// The sponsor in the rail and in the phone's bar: a square mark in the colour of the icons around it, so
// that it suits every theme, and a link to the sponsor's own page in a new tab.

import type { CSSProperties } from 'react';
import type { Sponsor } from '../domain/sponsor';

export function SponsorMark({ sponsor, size }: { sponsor: Sponsor; size: number }) {
  const { mark, initials } = sponsor;
  const box = { '--size': `${size}px` } as CSSProperties;
  if (!mark) return <span aria-hidden className="site-sponsor-letters font-logik-extended-bold" data-wide={initials.length > 1 ? '' : undefined} style={box}>{initials}</span>;
  const px = (share: number) => `${Math.round(share * size * 100) / 100}px`;
  const mask = `url(${JSON.stringify(mark.src)}) ${px(mark.left)} ${px(mark.top)} / ${px(mark.width)} ${px(mark.height)} no-repeat`;
  return <span aria-hidden className="site-sponsor-mark" style={{ ...box, WebkitMask: mask, mask }} />;
}

export const SponsorLink = ({ sponsor, className, children, ...rest }: { sponsor: Sponsor; className: string; children: React.ReactNode; 'data-rail-row'?: string }) => (
  <a href={sponsor.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={sponsor.name} className={className} {...rest}>{children}</a>
);
