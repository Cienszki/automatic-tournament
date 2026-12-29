'use client';

// The crest wall, a team (its band, line-up, matches and style) and a player.

import React, { useLayoutEffect, useRef, useState } from 'react';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import { ScreenTitle, Empty, Pane } from '../pieces/basics';
import { CrestWall, PlayerPanel, RosterHeroes, RosterList, TeamBand, TeamColor, TeamMatches, TeamPubs, TeamStyle, statsTeam } from '../pieces/team';
import type { Player, Team } from '../season/world';
import { t } from '../text';
import { cn } from '@/lib/utils';
import { NotFoundScreen } from './NotFoundScreen';
import type { ScreenProps } from './Screen';

/** From this width the columns stand side by side and fill the height they are given (teams.css). */
export const SIDE_BY_SIDE = 1200;
const LABEL_H = 34;

/** The size of an element before the first paint shows, so nothing jumps from one layout to the other. */
function useSize(): [React.RefObject<HTMLDivElement>, { w: number; h: number }] {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => { const c = getComputedStyle(el); const w = el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); const h = el.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom); setSize((o) => (Math.abs(o.w - w) < 1 && Math.abs(o.h - h) < 1 ? o : { w, h })); };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/**
 * Under a band: Skład, Mecze and Styl gry, side by side in the height the page gives them (few
 * matches: more of each game; many: pages), one under another on a phone. Before the team's first
 * game the line-up takes the room with what its players play. An open player (`player`) takes the
 * place of the last two columns, beside the line-up; `tools` are that panel's buttons.
 */
export function TeamColumns({ team, player, tools, onWide }: { team: Team; player?: Player | null; tools?: React.ReactNode; onWide?: (wide: boolean) => void }) {
  const season = useSeason();
  const [ref, size] = useSize();
  const wide = size.w >= SIDE_BY_SIDE - 60;
  useLayoutEffect(() => { if (size.w) onWide?.(wide); }, [wide, size.w, onWide]);
  const room = wide ? Math.max(380, size.h - LABEL_H) : null;
  const gap = 44;
  const col = wide ? (size.w - 2 * gap) / 3 : size.w >= 700 ? (size.w - gap) / 2 : size.w || 360;
  const plays = !!statsTeam(season, team.id)?.games.length;
  const open = wide && player ? player : null;
  const panel = open && (
    <div className="min-w-0 col-span-2"><PlayerPanel player={open} heading={false} room={room} width={2 * col + gap} tools={tools} /></div>
  );
  let columns: React.ReactNode;
  if (!season.drawn) {
    columns = open ? <><RosterList team={team} selected={open.id} room={room} width={col} />{panel}</> : <div className="col-span-full min-w-0"><RosterHeroes team={team} room={room} both={wide} /></div>;
  } else if (!season.hasStats) {
    columns = open ? <><RosterList team={team} selected={open.id} room={room} width={col} />{panel}</> : <><div className={cn('min-w-0', wide && 'col-span-2')}><RosterHeroes team={team} room={room} /></div><TeamMatches team={team} room={room} width={col} /></>;
  } else {
    // A team without a game of its own yet keeps the same three columns: the last one then shows what its players play in public games.
    columns = <><RosterList team={team} selected={player?.id} room={room} width={col} />{panel || <><TeamMatches team={team} room={room} width={col} />{plays ? <TeamStyle team={team} room={room} width={col} /> : <TeamPubs team={team} room={room} width={col} />}</>}</>;
  }
  return (
    <div ref={ref} className="v9-teamgrid site-gutter pt-5 pb-7 grid gap-y-8 content-start" data-wide={wide ? '' : undefined}
      style={{ columnGap: gap, gridTemplateColumns: `repeat(${wide ? 3 : size.w >= 700 ? 2 : 1}, minmax(0, 1fr))` }}>
      {columns}
    </div>
  );
}

/** Band and columns of one team, without a pane of its own. */
export function TeamBody({ team, compact }: { team: Team; compact?: boolean }) {
  return <TeamColor team={team}><TeamBand team={team} compact={compact} /><TeamColumns team={team} /></TeamColor>;
}

/** `band`: below the wall, the visitor's own team or the first one, as the live section opens. */
export function TeamsScreen({ title = true, density, band = true }: ScreenProps & { band?: boolean }) {
  const season = useSeason();
  const mine = useMyTeam();
  const shown = mine ?? season.teams[0] ?? null;
  return (
    <Pane className="flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll nav-in" style={{ color: 'var(--ink)' }}>
        {title && <ScreenTitle small={density === 'compact'} className="site-gutter pt-5 pb-3">{t('places.teams')}</ScreenTitle>}
        {!shown ? <Empty>{t('team.none')}</Empty> : (
          <TeamColor team={shown}>
            <div className={cn('site-gutter', title ? 'pb-4' : 'py-4')}><CrestWall selected={band ? shown.id : null} maxHeight={band ? 250 : 560} /></div>
            {band && <><TeamBand team={shown} compact={density === 'compact'} /><TeamColumns team={shown} /></>}
          </TeamColor>
        )}
      </div>
    </Pane>
  );
}

/** `wall`: the crests above, to move between teams, as on the live site. */
export function TeamScreen({ id, density, wall = false }: ScreenProps & { id: string; wall?: boolean }) {
  const season = useSeason();
  const team = season.team(id);
  if (!team) return <NotFoundScreen density={density} />;
  return (
    <Pane className="flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll nav-in" style={{ color: 'var(--ink)' }}>
        <TeamColor team={team}>
          {wall && <div className="site-gutter py-4"><CrestWall selected={team.id} maxHeight={190} /></div>}
          <TeamBand team={team} compact={density === 'compact'} />
          <TeamColumns team={team} />
        </TeamColor>
      </div>
    </Pane>
  );
}

/** `roster`: the team's line-up beside the player, to move between players. */
export function PlayerScreen({ team: teamId, id, density, roster = true }: ScreenProps & { team: string; id: string; roster?: boolean }) {
  const season = useSeason();
  const team = season.team(teamId);
  const player = season.player(teamId, id);
  if (!team || !player) return <NotFoundScreen density={density} />;
  return (
    <Pane className="flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll nav-in" style={{ color: 'var(--ink)' }}>
        <TeamColor team={team} className="site-gutter py-5">
          <div className={cn('grid gap-x-10 gap-y-8', roster && 'xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]')}>
            {roster && <div className="max-xl:order-2"><PlaceLink to={team.place} className="inline-flex items-center gap-2 mb-3 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{team.name}</PlaceLink><RosterList team={team} selected={player.id} /></div>}
            <PlayerPanel key={player.id} player={player} />
          </div>
        </TeamColor>
      </div>
    </Pane>
  );
}
