'use client';

// The phone's navigation "Arkusz" (under 1024 px, and on any touch screen; NAVIGATION.md section 7), ported from the
// prototype's `phone/arkusz.tsx`. No top bar: the page has the whole height. One bar at the bottom
// names where the visitor is (the place, and the current tab of its folder tabs) and holds the live
// match; a tap on it, or a swipe up, opens the sheet: the logo and the account at its top,
// every place as a large button, and search nearest the thumb. The places are the rail's.

import Link from 'next/link';
import { ChevronUp, Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ResizedImage } from '@/ui/resized-image';
import { pageName, phonePlaces, type NavEntry } from '../domain/navigation';
import { isBuilt } from '../domain/redirects';
import { AccountSheet, PhoneAccount, useUnread } from './Account';
import { currentTab } from './FolderTabs';
import { useFrame } from './frame-context';
import { Dot, PlaceIcon } from './icons';
import { prefersReducedMotion } from './motion';
import { barKey, PhoneLive, useBarState } from './PhoneLive';
import { PhoneSheet } from './PhoneSheet';
import { SponsorLink, SponsorMark } from './Sponsor';
import { useBrowserLayoutEffect } from './use-page-lock';
import './phone.css';

/** Whose site it is. Not a link: Start is the first place under it. */
function Logo() {
  const { data } = useFrame();
  const [failed, setFailed] = useState(false);
  const inline = failed ? null : data.logos.inline;
  return (
    <div className="site-sheet-logo">
      {inline ? <ResizedImage source={inline} alt={data.name} height={22} decoding="async" onError={() => setFailed(true)} />
        : <>{data.logos.organizer ? <ResizedImage source={data.logos.organizer} alt="" width={32} height={32} decoding="async" /> : <Trophy className="h-5 w-5 shrink-0" aria-hidden />}<b>{data.name}</b></>}
    </div>
  );
}

function PlacesSheet({ places, onClose }: { places: NavEntry[]; onClose: () => void }) {
  const { href, setSearchOpen } = useFrame();
  const t = useTranslations('site');
  const [account, setAccount] = useState(false);
  return (
    <>
      {/* Beside the places, not in them, so that nothing done in it reaches them. First: closed together, it gives the focus back to their sheet before that gives it to the bar. */}
      {account && <AccountSheet onClose={() => setAccount(false)} />}
      <PhoneSheet label={t('phone.places')} onClose={onClose} head={<div className="site-sheet-head"><Logo /><PhoneAccount open={account} onOpen={() => setAccount(true)} /></div>}>
        <nav aria-label={t('rail.label')}>
          <ul className="site-tiles">
            {places.map((p) => (
              <li key={p.id}>
                <Link href={href(p.place)} prefetch={isBuilt(p.place) ? undefined : false} aria-current={p.current ? 'page' : undefined} className="site-tile">
                  <PlaceIcon name={p.name} dot={p.dot} /><span>{t(`words.${p.name}`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <button type="button" onClick={() => setSearchOpen(true)} className="site-sheet-search"><Search aria-hidden />{t('search.open')}</button>
      </PhoneSheet>
    </>
  );
}

/** How far a finger goes up from the bar to open the sheet (px). It opens as the finger leaves: only then does Back count it as the visitor's own step. */
const SWIPE = { up: 24, aside: 48 };
function useSwipeUp(open: () => void) {
  const from = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: PointerEvent) => { from.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: PointerEvent) => {
      const start = from.current;
      from.current = null;
      if (start && start.y - e.clientY > SWIPE.up && Math.abs(e.clientX - start.x) < SWIPE.aside) open();
    },
    onPointerCancel: () => { from.current = null; },
  };
}

/** The arrow glides to its new place when what stands beside it comes, goes or changes its kind. */
function useGlide(beside: string) {
  const arrow = useRef<HTMLSpanElement>(null);
  const was = useRef<number | null>(null);
  useBrowserLayoutEffect(() => {
    const x = arrow.current?.getBoundingClientRect().x ?? 0;
    const by = was.current === null ? 0 : was.current - x;
    was.current = x;
    if (by !== 0 && !prefersReducedMotion()) arrow.current?.animate?.([{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }, [beside]);
  return arrow;
}

export function PhoneBar() {
  const { here, model, tabs, data: { sponsor } } = useFrame();
  const t = useTranslations('site');
  const [open, setOpen] = useState(false);
  const places = phonePlaces(model);
  const place = places.find((p) => p.current);
  const row = tabs?.[tabs.length - 1];
  const key = row ? currentTab(row, here) : null;
  const tab = row?.tabs.find((x) => x.key === key);
  const step = tab?.title ?? tab?.label;
  // A page beside the places (Regulamin) has its own name; “Miejsca” only where there is none.
  const page = pageName(here);
  const icon = place?.name ?? page;
  const word = place ? t(`words.${place.name}`) : page ? t(`places.${page}`) : t('phone.places');
  const waiting = useUnread() > 0 || places.some((p) => p.dot);
  const state = useBarState();
  const arrow = useGlide(barKey(state));
  const swipe = useSwipeUp(() => setOpen(true));
  // A move closes the sheet, also one made with the browser's own buttons.
  useEffect(() => setOpen(false), [here]);
  return (
    <>
      <div className="site-bar">
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={t('phone.open', { here: [word, step].filter(Boolean).join(', ') })}
          onClick={() => setOpen(true)} className="site-bar-open" {...swipe}>
          {icon ? <span className="site-bar-icon"><PlaceIcon name={icon} size={22} /></span> : <ChevronUp aria-hidden className="site-bar-icon" />}
          <span className="site-bar-words"><b>{word}</b><small>{step ?? '\u00a0'}</small></span>
          <span ref={arrow} aria-hidden className="site-bar-up"><ChevronUp />{waiting && <Dot />}</span>
        </button>
        {sponsor && <SponsorLink sponsor={sponsor} className="site-bar-sponsor"><SponsorMark sponsor={sponsor} size={26} /></SponsorLink>}
        <PhoneLive state={state} />
      </div>
      {open && <PlacesSheet places={places} onClose={() => setOpen(false)} />}
    </>
  );
}
