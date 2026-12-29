'use client';

// The side navigation "Pojedyncza 2" (NAVIGATION.md section 2), ported from the prototype's
// `v10-klasyka-z-boku/rail.tsx`. A 72 px column with no background that never opens:
//   - 24 px icons in 48 px slots, 12 px from the left edge; only the hovered icon turns into its word,
//     in its own place, at once (site.css), with a short close delay that forgives a slipping pointer;
//   - Start: the organizer's logo (a trophy without one); on hover the tournament's inline logo, or
//     its name, which is part of the link all over;
//   - the current place's icon filled in the accent colour, and one accent bar at the screen's edge
//     that slides to the new place (Start included);
//   - search and the account at the bottom. Nothing the page shows itself is here.
// The bar's place is computed from the rows' fixed sizes, so it is right in the server's HTML.

import Link from 'next/link';
import { Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ResizedImage } from '@/ui/resized-image';
import { railPlaces, type NavEntry } from '../domain/navigation';
import { isBuilt } from '../domain/redirects';
import { AccountItem } from './Account';
import { useFrame } from './frame-context';
import { PlaceIcon } from './icons';

/** The rail's sizes (px, before the large-window zoom), as site.css draws them. */
export const RAIL = { width: 72, startRow: 76, placesTop: 80, row: 54, bar: 24 } as const;

/** Where the accent bar stands: beside Start's mark, beside the i-th place, or nowhere (-1, null). */
export function edgeOffset(index: number | 'start' | null): number | null {
  if (index === null || index === -1) return null;
  if (index === 'start') return (RAIL.startRow - RAIL.bar) / 2;
  return RAIL.placesTop + index * RAIL.row + (RAIL.row - RAIL.bar) / 2;
}

function Mark() {
  const { data } = useFrame();
  const [failed, setFailed] = useState(false);
  if (!data.logos.organizer || failed) return <Trophy className="h-6 w-6" aria-hidden />;
  return <ResizedImage source={data.logos.organizer} alt="" width={36} height={36} decoding="async" onError={() => setFailed(true)} />;
}

function Wide() {
  const { data } = useFrame();
  const [failed, setFailed] = useState(false);
  if (!data.logos.inline || failed) return <b className="site-name">{data.name}</b>;
  return <ResizedImage source={data.logos.inline} alt="" height={30} decoding="async" onError={() => setFailed(true)} className="site-wide-logo" />;
}

function RailStart() {
  const { model, href, data } = useFrame();
  const t = useTranslations('site');
  return (
    <div className="site-markrow">
      {/* The home page is the old site's while it is not moved: nothing to prefetch (WP-08). */}
      <Link href={href(model.home.place)} prefetch={false} aria-label={t('rail.start', { name: data.name })}
        aria-current={model.home.current ? 'page' : undefined} className="site-start" data-rail-row="start">
        <span className="site-slot" data-rail-icon="start"><span className="site-glyph site-startmark"><Mark /></span></span>
        <span className="site-startwide"><Wide /></span>
      </Link>
    </div>
  );
}

function RailPlace({ entry }: { entry: NavEntry }) {
  const { href } = useFrame();
  const t = useTranslations('site');
  const label = t(`words.${entry.name}`);
  return (
    <Link href={href(entry.place)} prefetch={isBuilt(entry.place) ? undefined : false} aria-current={entry.current ? 'page' : undefined}
      aria-label={label} className="site-row site-place" data-rail-row={entry.id}>
      <span className="site-slot" data-rail-icon={entry.id}><span className="site-glyph"><PlaceIcon word={entry.id} dot={entry.dot} /></span></span>
      <b className="site-word" aria-hidden>{label}</b>
    </Link>
  );
}

function RailSearch() {
  const { setSearchOpen } = useFrame();
  const t = useTranslations('site');
  return (
    <button type="button" onClick={() => setSearchOpen(true)} aria-label={t('search.open')} aria-keyshortcuts="/ Control+K" className="site-row" data-rail-row="search">
      <span className="site-slot" data-rail-icon="search"><span className="site-glyph"><Search className="h-6 w-6" aria-hidden /></span></span>
      <b className="site-word" aria-hidden>{t('search.open')}</b>
    </button>
  );
}

/** The rail: Start, the places, then search and the account at the bottom. */
export function Rail() {
  const { model } = useFrame();
  const t = useTranslations('site');
  const places = railPlaces(model);
  const y = edgeOffset(model.home.current ? 'start' : places.findIndex((p) => p.current));
  return (
    <nav aria-label={t('rail.label')} className="site-rail-nav">
      <span aria-hidden className="site-edge" style={y === null ? { opacity: 0 } : { translate: `0 ${y}px` }} />
      <RailStart />
      <div className="site-places">{places.map((p) => <RailPlace key={p.id} entry={p} />)}</div>
      <div className="site-rail-bottom">
        <RailSearch />
        <AccountItem placement="rail" />
      </div>
    </nav>
  );
}
