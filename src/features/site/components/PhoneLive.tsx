'use client';

// The live match of a match day in the phone's bar (NAVIGATION.md section 7), so it covers nothing:
// its crests and score, a link that opens the match window; for several, how many, and a sheet that
// lists them. From the page, then from the live endpoint (`useLive`). Nothing here depends on the
// clock: a match is live when the tournament's data says so.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { TeamLogo } from '@/ui/TeamLogo';
import type { LiveMatch, LiveTeam } from '../domain/live';
import { useFrame } from './frame-context';
import { useLive } from './live';
import { PhoneSheet } from './PhoneSheet';

const Crest = ({ team, size }: { team: LiveTeam; size: number }) => (
  <span className="site-crest" style={{ width: size, height: size }}><TeamLogo name={team.name} src={team.logoUrl} fallbackClassName="site-crest-letter" /></span>
);
const LiveDot = () => <span aria-hidden className="site-live-dot site-live-dot-big" />;
const Score = ({ match: { teams: [a, b] } }: { match: LiveMatch }) => <b className="site-live-score font-logik-extended-bold">{a.score}:{b.score}</b>;

function useMatchLink(match: LiveMatch) {
  const { href } = useFrame();
  const router = useRouter();
  const t = useTranslations('site');
  const [a, b] = match.teams;
  const to = href({ kind: 'match', id: match.id });
  // Its page is asked for when a finger is on it, as Terminarz does.
  return {
    href: to, prefetch: false, scroll: false, onTouchStart: () => router.prefetch(to),
    'aria-label': `${t('phone.live')}: ${a.name} ${a.score}:${b.score} ${b.name}`,
  } as const;
}

function OneLive({ match, late }: { match: LiveMatch; late: boolean }) {
  const [a, b] = match.teams;
  return (
    <Link {...useMatchLink(match)} className="site-live" data-late={late ? '' : undefined}>
      <LiveDot /><Crest team={a} size={20} /><Score match={match} /><Crest team={b} size={20} />
    </Link>
  );
}

function LiveRow({ match }: { match: LiveMatch }) {
  const [a, b] = match.teams;
  return (
    <Link {...useMatchLink(match)} className="site-menu-row site-live-row">
      <LiveDot /><Crest team={a} size={20} /><span className="site-live-name">{a.name}</span><Score match={match} />
      <span className="site-live-name" data-side="b">{b.name}</span><Crest team={b} size={20} />
    </Link>
  );
}

function ManyLive({ matches, late }: { matches: LiveMatch[]; late: boolean }) {
  const t = useTranslations('site');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className="site-live" data-late={late ? '' : undefined}>
        <LiveDot /><b className="site-live-many">{t('phone.manyLive', { n: matches.length })}</b>
        <span aria-hidden className="site-live-crests">{matches.slice(0, 3).map((m) => <Crest key={m.id} team={m.teams[0]} size={16} />)}</span>
      </button>
      {open && (
        <PhoneSheet label={t('phone.liveMatches')} onClose={() => setOpen(false)}>
          <ul className="site-live-list">{matches.map((m) => <li key={m.id}><LiveRow match={m} /></li>)}</ul>
        </PhoneSheet>
      )}
    </>
  );
}

export function PhoneLive() {
  const { matches } = useLive();
  // One that starts while the visitor looks on fades in; one the page came with stands there at once.
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(true), []);
  const [came] = useState(matches.length > 0);
  if (matches.length === 0) return null;
  const late = shown && !came;
  return matches.length === 1 ? <OneLive match={matches[0]} late={late} /> : <ManyLive matches={matches} late={late} />;
}
