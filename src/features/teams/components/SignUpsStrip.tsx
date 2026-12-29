'use client';

// During the sign-ups, over the team's page: how many places are taken, until when, and the way in for
// a visitor without a team.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useFrame } from '@/features/site/frame';
import type { SignUps } from '../domain/band';
import { useNow, useUntil } from './Matches';

const two = (n: number) => String(n).padStart(2, '0');

/** The time left: in days, then ticking. It stands in a room of its own that is there from the first paint, for the words are the browser's (`.tm-signups-left`). */
function TimeLeft({ left }: { left: number }) {
  const until = useUntil();
  const s = Math.floor(left / 1000);
  if (left >= 48 * 3_600_000) return <>· {until(left)}</>;
  return <>· {s >= 3600 && `${Math.floor(s / 3600)}:`}{two(Math.floor((s % 3600) / 60))}:{two(s % 60)}</>;
}

export function SignUpsStrip({ signUps, registerHref }: { signUps: SignUps; registerHref: string }) {
  const t = useTranslations('teamPage.signups');
  const { visitor } = useFrame();
  const { taken, places, closes } = signUps;
  // The page is kept between visits, so only the browser knows that the time is up.
  const now = useNow(1000);
  const left = closes && now !== null ? Date.parse(closes.at) - now : null;
  const open = signUps.open && (left === null || left > 0);
  return (
    <div className="tm-signups">
      <span className="tm-signups-count"><span>{t('places')}</span><b className="font-logik-extended-bold">{places === null ? taken : t('of', { n: taken, all: places })}</b></span>
      {places !== null && <span aria-hidden className="tm-signups-bar"><i style={{ width: `${Math.min(100, (taken / places) * 100)}%` }} /></span>}
      {closes && open && <span className="tm-signups-until">{t('closes', { when: closes.when })} <span className="tm-signups-left">{left === null ? '\u00a0' : <TimeLeft left={left} />}</span></span>}
      {open && !visitor.places.team && <Link href={registerHref} className="tm-button font-logik-extended-bold">{t('register')}</Link>}
    </div>
  );
}
