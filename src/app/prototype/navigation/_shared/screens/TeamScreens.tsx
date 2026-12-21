'use client';

// The crest wall, a team (its band, line-up, matches and style) and a player.

import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import { ScreenTitle, Empty, Pane } from '../pieces/basics';
import { CrestWall, PlayerPanel, RosterList, TeamBand, TeamColor, TeamMatches, TeamStyle, teamMatchList } from '../pieces/team';
import type { Team } from '../season/world';
import { t } from '../text';
import { cn } from '@/lib/utils';
import { NotFoundScreen } from './NotFoundScreen';
import type { ScreenProps } from './Screen';

/** A team with this many matches or fewer has its matches under its line-up, not in a column of their own. */
export const FEW_MATCHES = 3;

/**
 * The columns under a band: Skład, Mecze and Styl gry. Before the draw there are no matches: the
 * line-up beside the players' heroes. With few matches, the matches go under the line-up and the
 * style takes the room of two columns, so no column stands nearly empty.
 */
export function TeamColumns({ team }: { team: Team }) {
  const season = useSeason();
  const grid = 'site-gutter py-5 grid gap-x-10 gap-y-8 grid-cols-1 md:grid-cols-2';
  if (!season.drawn) return <div className={grid}><RosterList team={team} /><TeamStyle team={team} /></div>;
  if (teamMatchList(season, team.id).length <= FEW_MATCHES) {
    return (
      <div className={cn(grid, 'xl:grid-cols-3')}>
        <div className="grid gap-8 content-start min-w-0"><RosterList team={team} /><TeamMatches team={team} /></div>
        <div className="xl:col-span-2 min-w-0"><TeamStyle team={team} wide /></div>
      </div>
    );
  }
  return <div className={cn(grid, 'xl:grid-cols-3')}><RosterList team={team} /><TeamMatches team={team} /><TeamStyle team={team} /></div>;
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
