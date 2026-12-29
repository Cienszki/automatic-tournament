'use client';

// What the phone's bar holds beside the place (NAVIGATION.md section 7), so it covers nothing. The
// live match of a match day: its crests and score, a link that opens the match window; for several,
// how many, and a sheet that lists them (`useLive`). While nothing is live: the next match with its
// weekday and time (the visitor's own team's, else the next one), or during the sign-ups how long
// they last. That depends on the clock, so the server's page only keeps its room and the browser
// fills it (`useBarState`).

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { TeamLogo } from '@/ui/TeamLogo';
import { soonOf, timeLeft, type ComingMatch, type LiveMatch, type Soon } from '../domain/live';
import { useFrame } from './frame-context';
import { useAhead, useLive } from './live';
import { PhoneSheet } from './PhoneSheet';

const Crest = ({ team, size }: { team: { name: string; logoUrl: string | null }; size: number }) => (
  <span className="site-crest" style={{ width: size, height: size }}><TeamLogo name={team.name} src={team.logoUrl} fallbackClassName="site-crest-letter" /></span>
);
const LiveDot = () => <span aria-hidden className="site-live-dot site-live-dot-big" />;
const Score = ({ match: { teams: [a, b] } }: { match: LiveMatch }) => <b className="site-live-score font-logik-extended-bold">{a.score}:{b.score}</b>;

function useMatchLink(id: string) {
  const { href } = useFrame();
  const router = useRouter();
  const to = href({ kind: 'match', id });
  // Its page is asked for when a finger is on it, as Terminarz does.
  return { href: to, prefetch: false, scroll: false, onTouchStart: () => router.prefetch(to) } as const;
}

function useLiveLabel({ teams: [a, b] }: LiveMatch): string {
  const t = useTranslations('site');
  return `${t('phone.live')}: ${a.name} ${a.score}:${b.score} ${b.name}`;
}

function OneLive({ match, late }: { match: LiveMatch; late: boolean }) {
  const [a, b] = match.teams;
  return (
    <Link {...useMatchLink(match.id)} aria-label={useLiveLabel(match)} className="site-live" data-late={late ? '' : undefined}>
      <LiveDot /><Crest team={a} size={20} /><Score match={match} /><Crest team={b} size={20} />
    </Link>
  );
}

function LiveRow({ match }: { match: LiveMatch }) {
  const [a, b] = match.teams;
  return (
    <Link {...useMatchLink(match.id)} aria-label={useLiveLabel(match)} className="site-menu-row site-live-row">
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

/** What the bar holds beside the place. `room`: the page cannot know it yet (nobody's clock), so its place is kept. */
export type BarState = { kind: 'live'; matches: LiveMatch[] } | { kind: 'room'; for: Soon['kind'] } | Soon | null;

const EVERY = 30_000;

/** What is live now, else what is next by the visitor's clock; nothing on Start, which says it itself. */
export function useBarState(): BarState {
  const { matches } = useLive();
  const ahead = useAhead();
  const { model, visitor } = useFrame();
  const [now, setNow] = useState<number | null>(null);
  const waits = matches.length === 0 && (ahead.closes !== null || ahead.matches.length > 0);
  useEffect(() => {
    if (!waits) return;
    const look = () => setNow(Date.now());
    look();
    const timer = window.setInterval(look, EVERY);
    return () => window.clearInterval(timer);
  }, [waits]);
  if (model.home.current) return null;
  if (matches.length > 0) return { kind: 'live', matches };
  if (!waits) return null;
  if (now === null) return { kind: 'room', for: ahead.closes !== null ? 'signups' : 'next' };
  return soonOf(ahead, visitor.places.team?.id ?? null, now);
}

/** Tells the states of different widths apart. */
export const barKey = (state: BarState): string => (state?.kind === 'live' ? `live-${state.matches.length}` : state?.kind === 'room' ? state.for : state?.kind ?? '');

function NextUp({ match, mine }: { match: ComingMatch; mine: boolean }) {
  const t = useTranslations('site');
  const names = match.teams.flatMap((x) => (x ? [x.name] : []));
  return (
    <Link {...useMatchLink(match.id)} aria-label={[t(mine ? 'phone.myNext' : 'phone.next'), names.join(' – '), match.whenLong].filter(Boolean).join(', ')} className="site-live site-soon" data-for="next">
      {match.teams.map((team, i) => team && <Crest key={i} team={team} size={18} />)}
      <b>{match.when}</b>
    </Link>
  );
}

function SignUpsEnd({ closes }: { closes: number }) {
  const { data } = useFrame();
  const t = useTranslations('site');
  const { unit, n } = timeLeft(closes, Date.now());
  return <Link href={`${data.base}/register`} prefetch={false} className="site-live site-soon" data-for="signups"><b>{t('phone.signUps')}</b><span>· {t(`phone.${unit}`, { n })}</span></Link>;
}

export function PhoneLive({ state }: { state: BarState }) {
  // A match that starts while the visitor looks on fades in; one the page came with stands there at once.
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(true), []);
  const [came] = useState(state?.kind === 'live');
  if (!state) return null;
  if (state.kind === 'room') return <span aria-hidden className="site-live site-soon" data-for={state.for} />;
  if (state.kind === 'signups') return <SignUpsEnd closes={state.closes} />;
  if (state.kind === 'next') return <NextUp key={state.match.id} match={state.match} mine={state.mine} />;
  const { matches } = state;
  const late = shown && !came;
  return matches.length === 1 ? <OneLive match={matches[0]} late={late} /> : <ManyLive matches={matches} late={late} />;
}
