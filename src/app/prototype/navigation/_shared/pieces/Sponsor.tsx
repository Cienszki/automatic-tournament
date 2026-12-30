'use client';

// The tournament's sponsor as one more place of the navigation (owner, 2026-12-30): its square mark where the
// other places have an icon, its name as the word, and a link to its own page in a new tab. The mark takes the
// colour of the text around it, so it works on every theme.

import React from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../context';
import { SPONSORS, type Sponsor } from '../fixtures/sponsor';

export function useSponsor(): Sponsor | null {
  const season = useSeason();
  const { tournament } = useTournament();
  const s = SPONSORS[season.world.slug];
  return s ? { ...s, url: tournament?.navbarSponsor?.url || s.url } : null;
}

export function SponsorMark({ sponsor, size = 28 }: { sponsor: Sponsor; size?: number }) {
  const m = sponsor.mark;
  if (!m) return <span aria-hidden className="font-logik-extended-bold grid place-items-center" style={{ width: size, height: size, border: '2px solid currentColor', borderRadius: 7, fontSize: size * (sponsor.initials.length > 1 ? 0.4 : 0.56), lineHeight: 1 }}>{sponsor.initials}</span>;
  const [x, y, w] = m.crop;
  const k = size / w;
  const mask = `url("/_next/image?url=${encodeURIComponent(m.src)}&w=1200&q=75") ${-x * k}px ${-y * k}px / ${m.w * k}px ${m.h * k}px no-repeat`;
  return <span aria-hidden className="block" style={{ width: size, height: size, background: 'currentColor', WebkitMask: mask, mask }} />;
}

export const SponsorLink = ({ sponsor, children, ...rest }: { sponsor: Sponsor } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a href={sponsor.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={sponsor.name} {...rest}>{children}</a>
);
