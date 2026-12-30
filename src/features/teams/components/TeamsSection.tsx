'use client';

// Drużyny around each of its pages: the band of teams with the shown team's header, the sign-ups, and
// under them the page (a team's columns, with a player's panel in them). It stays while the visitor
// goes from team to team, so the band moves by itself and nothing is drawn again.

import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { useTournament } from '@/context/TournamentContext';
import type { Place } from '@/features/site';
import { useFrame, type Beside } from '@/features/site/frame';
import type { BandTeam, SignUps } from '../domain/band';
import { SignUpsStrip } from './SignUpsStrip';
import { TeamBand } from './Stripes';
import { TeamsProvider, useTeams, vars } from './teams-context';
import './teams.css';
import './band.css';
import './player.css';

/** The teams on both sides in the band, or the players on both sides in the line-up when one is open. */
function useBeside(): Beside | null {
  const { teams, shown, player } = useTeams();
  const t = useTranslations('teamPage');
  return useMemo(() => {
    if (!shown) return null;
    const sides = <T,>(list: readonly T[], i: number, place: (x: T) => Place) => ({ prev: i > 0 ? place(list[i - 1]) : null, next: i >= 0 && i < list.length - 1 ? place(list[i + 1]) : null });
    if (player) return { ...sides(shown.players, shown.players.indexOf(player), (id) => ({ kind: 'player', team: shown.slug, id })), replace: true, labels: { prev: t('prevPlayer'), next: t('nextPlayer') } };
    return { ...sides(teams, teams.indexOf(shown), (x) => ({ kind: 'team', id: x.slug })), labels: { prev: t('prevTeam'), next: t('nextTeam') } };
  }, [teams, shown, player, t]);
}

const SWIPE = { along: 70, across: 50 };
/** The band and a player's panel over the page: a swipe there is theirs. */
const OWN_SWIPE = '.tm-row-band, .tm-side, .tm-scrim';

/** Whether a swipe that starts at `el` belongs to something in the page: the above, or whatever scrolls sideways. */
function hasOwnSwipe(el: Element, root: Element): boolean {
  if (el.closest(OWN_SWIPE)) return true;
  for (let x: Element | null = el; x && x !== root; x = x.parentElement) {
    if (x.scrollWidth > x.clientWidth && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
  }
  return false;
}

/** A swipe on a phone goes to the team beside. */
function useSwipe(beside: Beside | null) {
  const { go, href } = useFrame();
  const from = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const one = e.touches.length === 1 && !hasOwnSwipe(e.target as Element, e.currentTarget);
      from.current = one ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    onTouchCancel: () => { from.current = null; },
    onTouchEnd: (e: TouchEvent) => {
      const start = from.current;
      from.current = null;
      if (!start) return;
      const [dx, dy] = [e.changedTouches[0].clientX - start.x, e.changedTouches[0].clientY - start.y];
      if (Math.abs(dx) < SWIPE.along || Math.abs(dy) > SWIPE.across) return;
      const to = dx < 0 ? beside?.next : beside?.prev;
      if (to) go(href(to));
    },
  };
}

/** A member of a team who comes to Drużyny itself is led on to their next rival, or to their own team when there is none yet. */
function useOwnDoor() {
  const { here, going, go, href, visitor } = useFrame();
  const { bySlug } = useTeams();
  const own = visitor.places.team?.slug;
  const to = own === undefined ? undefined : bySlug.get(own)?.rival ?? own;
  const waits = here.kind === 'teams' && going === null && to !== undefined;
  useEffect(() => { if (waits) go(href({ kind: 'team', id: to! }), { replace: true }); }, [waits, to, go, href]);
}

/** From far down the page: a new team is read from its top. */
const FAR_DOWN = 400;

function Section({ signUps, registerHref, children }: { signUps: SignUps | null; registerHref: string; children: ReactNode }) {
  const t = useTranslations('teamPage');
  const { setBeside } = useFrame();
  const { teams, shown, player } = useTeams();
  const { theme } = useTournament();
  const beside = useBeside();
  useEffect(() => { setBeside(beside); return () => setBeside(null); }, [beside, setBeside]);
  const swipe = useSwipe(beside);
  useOwnDoor();
  const last = useRef(shown?.id);
  const first = useRef(`${shown?.id} ${player}`);
  const [went, setWent] = useState(false);
  useEffect(() => { if (`${shown?.id} ${player}` !== first.current) setWent(true); }, [shown?.id, player]);
  useEffect(() => {
    if (last.current === shown?.id) return;
    last.current = shown?.id;
    if (window.scrollY > FAR_DOWN) window.scrollTo(0, 0);
  }, [shown?.id]);
  return (
    // What won is drawn in the theme's heading colour where the organizer chose one (teams.css has the rest).
    <div className="tm" data-went={went ? '' : undefined} style={theme.headingColor ? vars({ '--mark': theme.headingColor }) : undefined} {...swipe}>
      {shown && <TeamBand team={shown} />}
      {signUps && <SignUpsStrip signUps={signUps} registerHref={registerHref} />}
      {teams.length === 0 && <p className="tm-none">{t('none')}</p>}
      {children}
    </div>
  );
}

export function TeamsSection({ teams, opening, mmrCap, ...rest }: { teams: BandTeam[]; opening: string | null; mmrCap: number | null; signUps: SignUps | null; registerHref: string; children: ReactNode }) {
  return <TeamsProvider teams={teams} opening={opening} mmrCap={mmrCap}><Section {...rest} /></TeamsProvider>;
}
