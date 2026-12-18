'use client';

// Drużyny, laid out as the live site: the team selector (Selectors.tsx), then one team: its band
// (crest, name, tag, record, games, win %, captain, next match, last series), then Skład, Mecze and
// Styl gry side by side (stacked on a phone). /teams opens a team at once: the visitor's own, else
// the first. A player opens as a panel over the right of the team's page.

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { Empty, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { PlayerPanel, TeamBand, TeamColor } from '../../_shared/pieces/team';
import type { Place } from '../../_shared/places';
import { TeamColumns } from '../../_shared/screens/TeamScreens';
import { neighbours } from '../../_shared/season/resolve';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { NotFoundScreen } from '../../_shared/screens/NotFoundScreen';
import { arrivedInTransition } from './motion';
import { useCentered } from './Rows';
import { TeamPicker } from './Selectors';
import { TEAM_SELECTORS, TeamSelectorPage } from './TeamSelectors';

/** A player as a panel over the right of the team's page; the team stays in view. */
function PlayerDrawer({ team, id }: { team: Team; id: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const player = season.player(team.id, id);
  const ref = useRef<HTMLDivElement>(null);
  const enter = useRef(!arrivedInTransition());
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [id]);
  const back: Place = team.place;
  if (!player) return null;
  const { prev, next } = neighbours(season, player.place);
  const arrow = (to: Place | null, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]';
    return to ? <PlaceLink to={to} replace aria-label={t(side === 'left' ? 'team.prevPlayer' : 'team.nextPlayer')} className={cls}><Icon className="w-4 h-4" aria-hidden /></PlaceLink> : <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
  };
  return (
    <>
      <PlaceLink to={back} aria-label={t('team.close')} tabIndex={-1} className="v9-drawer-scrim fixed inset-0 z-[24]" />
      <aside className={cn('v9-drawer fixed right-0 z-[25] flex flex-col', enter.current && 'v9-drawer-in')} aria-label={player.name} style={{ background: 'var(--surface)', color: 'var(--ink)' }}>
        <div className="shrink-0 flex items-center gap-2 h-12 pl-4 pr-2" style={{ borderBottom: '1px solid var(--line)' }}>
          <TeamCrest team={team} size={22} />
          <span className="text-[13px] truncate" style={{ color: 'var(--ink-muted)' }}>{team.name}</span>
          <span className="ml-auto flex items-center">
            {arrow(prev, 'left')}{arrow(next, 'right')}
            <PlaceLink to={back} aria-label={t('team.close')} className="w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]"><X className="w-4 h-4" aria-hidden /></PlaceLink>
          </span>
        </div>
        <div ref={ref} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll">
          <Pane className="!h-auto"><div key={player.id} className="site-gutter py-5 nav-in"><PlayerPanel player={player} /></div></Pane>
        </div>
      </aside>
    </>
  );
}

/** On a phone: one row of crests to swipe, the chosen one kept in the middle. */
function CrestStrip({ selected }: { selected: string }) {
  const season = useSeason();
  const strip = useRef<HTMLDivElement>(null);
  useCentered(strip, selected);
  return (
    <div ref={strip} className="v9-crest-strip py-3">
      {season.teams.map((x) => (
        <PlaceLink key={x.id} to={x.place} aria-current={x.id === selected ? 'page' : undefined}>
          <TeamCrest team={x} size={40} />
          <span className="w-full text-center text-[10.5px] font-semibold leading-tight line-clamp-2" style={{ color: 'var(--ink)' }}>{x.name}</span>
        </PlaceLink>
      ))}
    </div>
  );
}

/**
 * `strip={false}`: without the team selector above (a side column that lists the teams itself).
 * `variants`: v10, which chooses among its own six team selectors on a computer (TeamSelectors.tsx, &teams=N).
 */
export function TeamsPage({ id, player, strip = true, variants = false }: { id?: string; player?: string; strip?: boolean; variants?: boolean }) {
  const season = useSeason();
  const nav = useNav();
  const v = variants ? (TEAM_SELECTORS[nav.choice.teams] ? nav.choice.teams : 1) : 0;
  const mine = useMyTeam();
  const team = id ? season.team(id) : mine ?? season.teams[0] ?? null;
  const touch = useRef<{ x: number; y: number } | null>(null);
  if (id && !team) return <NotFoundScreen />;
  return (
    <>
      <Pane className="!h-auto">
        {!team ? <div className="py-16"><Empty>{shared('team.none')}</Empty></div> : (
          <div onTouchStart={(e) => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY }; }}
            onTouchEnd={(e) => {
              const from = touch.current;
              touch.current = null;
              if (!from || player) return;
              const p = e.changedTouches[0];
              const dx = p.clientX - from.x;
              if (Math.abs(dx) < 70 || Math.abs(p.clientY - from.y) > 50) return;
              if ((e.target as HTMLElement).closest('.v9-strip, .overflow-x-auto, [data-v9-crests]')) return;
              const { prev, next } = neighbours(season, team.place);
              const to = dx < 0 ? next : prev;
              if (to) nav.go(to);
            }}>
            {v > 0 && <div className="max-lg:hidden"><TeamSelectorPage v={v} team={team} /></div>}
            <div className={cn(v > 0 && 'lg:hidden')}>
              {strip && (
                <div data-v9-crests="" className="v9-crests">
                  <div className="max-sm:hidden site-gutter pt-4 pb-3"><TeamPicker selected={team.id} /></div>
                  {/* The strip's own display (klasyka.css) would beat sm:hidden on its element. */}
                  <div className="sm:hidden"><CrestStrip selected={team.id} /></div>
                </div>
              )}
              <TeamColor team={team}>
                <div className="v9-band"><TeamBand team={team} /></div>
                <div className="v9-teamcols v9-fade" key={team.id}><TeamColumns team={team} /></div>
              </TeamColor>
            </div>
          </div>
        )}
      </Pane>
      {team && player && <TeamColor team={team}><PlayerDrawer team={team} id={player} /></TeamColor>}
    </>
  );
}
