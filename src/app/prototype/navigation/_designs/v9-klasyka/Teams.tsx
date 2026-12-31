'use client';

// Drużyny, laid out as the live site: the team selector ("Pasy", TeamStripes.tsx), whose chosen stripe
// is the team's header (crest, name, tag and motto, games, fantasy points, MMR, the captain's Discord);
// then Skład, Mecze (the next match marked in it) and Styl gry side by side, stacked on a phone. /teams
// opens a team at once: the visitor's own, else the first. During sign-ups, how many places are taken
// and the way to sign up. A player opens beside the line-up, in the place of the other two columns; on
// a phone, over the page. From 1200 px of width the page is exactly as tall as the window (teams.css).

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, usePersona, useSeason } from '../../_shared/context';
import { limitOf } from '../../_shared/fixtures/registration';
import { PlaceLink, useNav } from '../../_shared/nav';
import { Empty, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { PrimaryLink } from '../../_shared/pieces/links';
import { Countdown } from '../../_shared/pieces/matches';
import { PlayerPanel, TeamBand, TeamColor } from '../../_shared/pieces/team';
import type { Place } from '../../_shared/places';
import { TeamColumns } from '../../_shared/screens/TeamScreens';
import { teamsInOrder } from '../../_shared/season/order';
import { neighbours } from '../../_shared/season/resolve';
import { words } from '../../_shared/season/time';
import type { Player, Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { NotFoundScreen } from '../../_shared/screens/NotFoundScreen';
import { arrivedInTransition } from './motion';
import { PhoneStripes, TeamStripes, useCrestsReady, useSwap } from './TeamStripes';

/** The player's own buttons: the previous and the next player of the team, and the ×. */
function PlayerTools({ team, player }: { team: Team; player: Player }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const { prev, next } = neighbours(season, player.place);
  const cls = 'w-9 h-9 max-lg:w-11 max-lg:h-11 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]';
  const arrow = (to: Place | null, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    return to ? <PlaceLink to={to} replace aria-label={t(side === 'left' ? 'team.prevPlayer' : 'team.nextPlayer')} className={cls}><Icon className="w-4 h-4" aria-hidden /></PlaceLink> : <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
  };
  return (
    <span className="flex items-center -my-2" style={{ color: 'var(--ink)' }}>
      {arrow(prev, 'left')}{arrow(next, 'right')}
      <PlaceLink to={team.place} aria-label={t('team.close')} className={cls}><X className="w-[18px] h-[18px]" aria-hidden /></PlaceLink>
    </span>
  );
}

/** Where the columns stand one under another (a phone), the player slides over the team's page. */
function PlayerDrawer({ team, player }: { team: Team; player: Player }) {
  const t = useTranslations('v9');
  const ref = useRef<HTMLDivElement>(null);
  const enter = useRef(!arrivedInTransition());
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [player.id]);
  return (
    <>
      <PlaceLink to={team.place} aria-label={t('team.close')} tabIndex={-1} className="v9-drawer-scrim fixed inset-0 z-[24]" />
      <aside className={cn('v9-drawer fixed right-0 z-[25] flex flex-col', enter.current && 'v9-drawer-in')} aria-label={player.name} style={{ background: 'var(--surface)', color: 'var(--ink)' }}>
        <div className="shrink-0 flex items-center gap-2 h-12 pl-4 pr-2" style={{ borderBottom: '1px solid var(--line)' }}>
          <TeamCrest team={team} size={22} />
          <span className="text-[13px] truncate" style={{ color: 'var(--ink-muted)' }}>{team.name}</span>
          <span className="ml-auto"><PlayerTools team={team} player={player} /></span>
        </div>
        <div ref={ref} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll">
          <Pane className="!h-auto"><div key={player.id} className="site-gutter py-5 nav-in"><PlayerPanel player={player} heading={false} /></div></Pane>
        </div>
      </aside>
    </>
  );
}

/** During sign-ups: how many places are taken, until when, and (for a visitor without a team) the way in. */
function SignUps() {
  const season = useSeason();
  const persona = usePersona();
  if (season.drawn) return null;
  const all = limitOf(season.world);
  const n = season.signedUp.length;
  const closes = words(season.registration.closes, season.zone);
  return (
    <div className="site-gutter pt-5">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pb-5" style={{ borderBottom: '1px solid var(--line)' }}>
        <span className="flex items-baseline gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--ink-muted)' }}>{shared('teamPage.places')}</span>
          <span className="font-logik-extended-bold tabular-nums text-[26px] leading-none" style={{ color: 'var(--ink-heading)' }}>{all ? shared('teamPage.placesOf', { n, all }) : n}</span>
        </span>
        {all !== null && <span aria-hidden className="relative h-1.5 flex-1 min-w-[120px] max-w-[320px] rounded-full overflow-hidden" style={{ background: 'var(--line)' }}>
          <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, (n / Math.max(1, all)) * 100)}%`, background: 'var(--accent)' }} />
        </span>}
        {season.registrationOpen && <span className="text-[14px] tabular-nums" style={{ color: 'var(--ink)' }}>{shared('teamPage.closes', { date: closes.date, time: closes.time })} · <Countdown to={season.registration.closes} /></span>}
        {season.registrationOpen && !persona.team && <PrimaryLink to={{ kind: 'account', tab: 'register' }} className="ml-auto">{shared('teamPage.register')}</PrimaryLink>}
      </div>
    </div>
  );
}

/**
 * `selectors`: with a team selector, the stripes of TeamStripes.tsx (a row of them on a phone); without
 * it (the pages one under another, Flow.tsx) the team's header alone.
 */
export function TeamsPage({ id, player, selectors = true }: { id?: string; player?: string; selectors?: boolean }) {
  const season = useSeason();
  const nav = useNav();
  const mine = useMyTeam();
  const ready = useCrestsReady();
  // Crests that were not here yet: the page comes out of a mist of its own once they are.
  const [late] = useState(() => !ready);
  const team = id ? season.team(id) : mine ?? teamsInOrder(season)[0] ?? null;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { swap, keep } = useSwap();
  const [wide, setWide] = useState<boolean | null>(null);
  // The page stays when the team changes (Frame.tsx): back to the top only from far down it.
  const shownId = team?.id;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (window.scrollY > 400) window.scrollTo(0, 0);
  }, [shownId]);
  if (id && !team) return <NotFoundScreen />;
  const open = team && player ? season.player(team.id, player) : null;
  return (
    <>
      <Pane className="!h-auto">
        {!team ? <div className="py-16"><Empty>{shared('team.none')}</Empty></div> : (
          <div className="v9-teampage" data-ready={ready ? '' : undefined} data-late={late ? '' : undefined} onTouchStart={(e) => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY }; }}
            onTouchEnd={(e) => {
              const from = touch.current;
              touch.current = null;
              if (!from || player) return;
              const p = e.changedTouches[0];
              const dx = p.clientX - from.x;
              if (Math.abs(dx) < 70 || Math.abs(p.clientY - from.y) > 50) return;
              if ((e.target as HTMLElement).closest('.v9-strip, .overflow-x-auto, [data-v9-pasy-phone]')) return;
              const { prev, next } = neighbours(season, team.place);
              const to = dx < 0 ? next : prev;
              if (to) nav.go(to, { query: keep });
            }}>
            {selectors && <div className="max-lg:hidden"><TeamStripes team={team} swap={swap} keep={keep} /></div>}
            <TeamColor team={team} className="v9-teambody">
              <div className={cn(selectors && 'lg:hidden')}>
                {selectors && <PhoneStripes team={team} keep={keep} />}
                <div className="v9-band"><TeamBand team={team} swap={swap} /></div>
              </div>
              <SignUps />
              <div className="v9-teamcols"><TeamColumns team={team} player={open} onWide={setWide} tools={open && <PlayerTools team={team} player={open} />} /></div>
            </TeamColor>
          </div>
        )}
      </Pane>
      {team && open && wide === false && <TeamColor team={team}><PlayerDrawer team={team} player={open} /></TeamColor>}
    </>
  );
}
