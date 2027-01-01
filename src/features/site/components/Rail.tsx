'use client';

// The side navigation "Pojedyncza 2" (NAVIGATION.md section 2), ported from the prototype's
// `v10-klasyka-z-boku/rail.tsx`. A 72 px column with no background that never opens:
//   - 24 px icons in 48 px slots, 12 px from the left edge; only the hovered icon turns into its word,
//     in its own place, at once (site.css), with a short close delay that forgives a slipping pointer;
//   - Start: the organizer's logo (a trophy without one); on hover the tournament's inline logo, or
//     its name, which is part of the link all over;
//   - the current place's icon filled in the accent colour, and one accent bar at the screen's edge
//     that slides to the new place (Start included);
//   - the sponsor, search and the account at the bottom. Nothing the page shows itself is here.
// The rows are lower where a short window has no room for them all, and the bar follows them: both are
// worked out in CSS from the number of places (site.css), so they are right in the server's HTML.

import Link from 'next/link';
import { Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type CSSProperties } from 'react';
import { ResizedImage } from '@/ui/resized-image';
import { railPlaces, type NavEntry } from '../domain/navigation';
import { isBuilt } from '../domain/redirects';
import { AccountItem } from './Account';
import { useFrame } from './frame-context';
import { PlaceIcon } from './icons';
import { SponsorLink, SponsorMark } from './Sponsor';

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
      <span className="site-slot" data-rail-icon={entry.id}><span className="site-glyph"><PlaceIcon name={entry.name} dot={entry.dot} /></span></span>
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

function RailSponsor() {
  const { sponsor } = useFrame().data;
  if (!sponsor) return null;
  return (
    <SponsorLink sponsor={sponsor} className="site-row" data-rail-row="sponsor">
      <span className="site-slot" data-rail-icon="sponsor"><span className="site-glyph"><SponsorMark sponsor={sponsor} size={28} /></span></span>
      <b className="site-word" aria-hidden>{sponsor.name}</b>
    </SponsorLink>
  );
}

/** The rail: Start, the places, then the sponsor, search and the account at the bottom. */
export function Rail() {
  const { model, data } = useFrame();
  const t = useTranslations('site');
  const places = railPlaces(model);
  const at = places.findIndex((p) => p.current);
  return (
    <nav aria-label={t('rail.label')} className="site-rail-nav" style={{ '--places': places.length, '--below': data.sponsor ? 3 : 2 } as CSSProperties}>
      {/* Beside the current place, beside Start, or nowhere. */}
      <span aria-hidden className="site-edge" data-at={model.home.current ? 'start' : at < 0 ? 'none' : 'place'} style={{ '--at': Math.max(at, 0) } as CSSProperties} />
      <RailStart />
      <div className="site-places">{places.map((p) => <RailPlace key={p.id} entry={p} />)}</div>
      <div className="site-rail-bottom">
        <RailSponsor />
        <RailSearch />
        <AccountItem />
      </div>
    </nav>
  );
}
