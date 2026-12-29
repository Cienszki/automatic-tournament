'use client';

// One team under the band: Skład, Mecze and Styl gry side by side in the window's height, one under
// another where there is no room. Before the team's first game what its players play takes the room of
// what is not there yet. An open player (`children`, the player's own page) takes the place of the last
// two columns, beside the line-up; where the columns stand one under another it slides over the page.

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, type ReactNode } from 'react';
import type { NameFits } from '../domain/band';
import type { HeroFaces } from '../domain/heroes';
import type { TeamPage } from '../domain/team-page';
import { Matches } from './Matches';
import { Crest, PlaceLink } from './parts';
import { Pubs, Roster } from './Roster';
import { Style } from './Style';
import { teamVars, useTeams } from './teams-context';

/** The player's own buttons: the previous and the next player of the team, and the ×. */
function PlayerTools({ team, players, player }: { team: string; players: string[]; player: string }) {
  const t = useTranslations('teamPage');
  const i = players.indexOf(player);
  const arrow = (to: string | undefined, name: string, Icon: typeof X) => (to
    ? <PlaceLink to={{ kind: 'player', team, id: to }} replace aria-label={name}><Icon aria-hidden /></PlaceLink>
    : <span aria-hidden><Icon /></span>);
  return (
    <span className="tm-tools">
      {arrow(i > 0 ? players[i - 1] : undefined, t('prevPlayer'), ChevronLeft)}
      {arrow(i >= 0 ? players[i + 1] : undefined, t('nextPlayer'), ChevronRight)}
      <PlaceLink to={{ kind: 'team', id: team }} aria-label={t('closePlayer')}><X aria-hidden /></PlaceLink>
    </span>
  );
}

function PlayerSide({ page, player, children }: { page: TeamPage; player: string; children: ReactNode }) {
  const t = useTranslations('teamPage');
  const { teams } = useTeams();
  const team = teams.find((x) => x.slug === page.slug);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { scroll.current?.scrollTo?.({ top: 0 }); }, [player]);
  return (
    <>
      <PlaceLink to={{ kind: 'team', id: page.slug }} aria-label={t('closePlayer')} tabIndex={-1} className="tm-scrim" />
      <aside className="tm-side" aria-label={page.players.find((p) => p.slug === player)?.name}>
        <div className="tm-side-bar"><Crest team={team} /><span>{team?.name}</span><PlayerTools team={page.slug} players={page.players.map((p) => p.slug)} player={player} /></div>
        <div ref={scroll} className="tm-side-in">{children}</div>
      </aside>
    </>
  );
}

interface Props { page: TeamPage; faces: HeroFaces; fits: NameFits; /** The matches are paired. */ drawn: boolean; /** Games of the season are played. */ played: boolean; children?: ReactNode }

export function TeamColumns({ page, faces, fits, drawn, played, children }: Props) {
  const { teams, shown, player } = useTeams();
  const team = teams.find((t) => t.slug === page.slug);
  const { players, coach, matches, style } = page;
  const open = shown?.slug === page.slug ? player : null;
  return (
    <div className="tm-cols" style={teamVars(team)} data-stage={!drawn ? 'sign-ups' : !played ? 'first' : undefined} data-player={open ? '' : undefined} data-late={shown?.slug === page.slug ? undefined : ''}>
      <Roster team={page.slug} players={players} coach={coach} faces={faces} fits={fits} strips={!drawn ? 'both' : !played ? 'recent' : 'none'} />
      {drawn && <Matches list={matches} faces={faces} />}
      {played && (style ? <Style style={style} faces={faces} /> : <Pubs players={players} faces={faces} />)}
      {open && <PlayerSide page={page} player={open}>{children}</PlayerSide>}
    </div>
  );
}
