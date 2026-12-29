// The end of a race's line: who has won the prize, or who stands closest to it now. Teams and
// players lead to their pages.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { hrefOf, type Place } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';
import type { Leader } from '../../domain/leaders';
import type { NamedPlayer, PrizeTeam, Standing } from '../../domain/race';
import { Avatar } from './Avatar';

const CRESTS = 16;

interface To { base: string; place: Place | null; className?: string; children: ReactNode; label?: string; first?: boolean }
/** A place's link, or the same words without one (a player whose team is not known). */
function ToPlace({ base, place, label, first, ...rest }: To) {
  const own = { ...rest, title: label, 'data-first': first ? '' : undefined };
  return place ? <Link href={hrefOf(base, place)} prefetch={false} aria-label={label} {...own} /> : <span {...own} />;
}
const teamPlace = (id: string): Place => ({ kind: 'team', id });
const playerPlace = (teamId: string | null, id: string): Place | null => (teamId ? { kind: 'player', team: teamId, id } : null);

const Crest = ({ team, size }: { team: PrizeTeam; size: number }) => (
  <span className="wy-crest" style={{ '--size': `${size}px` } as CSSProperties}><TeamLogo name={team.name} src={team.logoUrl} /></span>
);

function Leaders({ leaders, base }: { leaders: Leader[]; base: string }) {
  return (
    <div className="wy-top">
      {leaders.map((x) => (
        <ToPlace key={x.playerId} base={base} place={playerPlace(x.teamId, x.playerId)} className="wy-leader" first={x.first}>
          <Avatar name={x.name} src={x.avatarUrl} size={x.first ? 48 : 30} /><span>{x.name}</span><b className="font-logik-extended-bold">{x.value}</b>
        </ToPlace>
      ))}
    </div>
  );
}

function Running({ teams, of, base }: { teams: PrizeTeam[]; of: number; base: string }) {
  const t = useTranslations('prizesPage');
  return (
    <>
      <span className="wy-crests">
        {teams.slice(0, CRESTS).map((team) => <ToPlace key={team.id} base={base} place={teamPlace(team.id)} label={team.name}><Crest team={team} size={teams.length > 8 ? 34 : 46} /></ToPlace>)}
      </span>
      <small>{t('running', { n: teams.length, of })}</small>
    </>
  );
}

function Player({ player: { id, name, teamId, avatarUrl }, base }: { player: NamedPlayer; base: string }) {
  const t = useTranslations('prizesPage');
  const shown = name ?? t('unknownPlayer', { id });
  return (
    <div className="wy-won">
      <ToPlace base={base} place={playerPlace(teamId, id)} className="wy-holder"><Avatar name={shown} src={avatarUrl} size={54} /><span>{shown}</span></ToPlace>
    </div>
  );
}

export function Now({ now, base }: { now: Standing; base: string }) {
  const t = useTranslations('prizesPage');
  switch (now.kind) {
    case 'won': return (
      <div className="wy-won">
        {now.teams.map((team) => <ToPlace key={team.id} base={base} place={teamPlace(team.id)} className="wy-holder"><Crest team={team} size={54} /><span>{team.name}</span></ToPlace>)}
      </div>
    );
    case 'running': return <Running teams={now.teams} of={now.of} base={base} />;
    case 'leaders': return <Leaders leaders={now.leaders} base={base} />;
    case 'player': return <Player player={now.player} base={base} />;
    case 'name': return <div className="wy-won"><span className="wy-holder"><span>{now.name}</span></span></div>;
    case 'open': return <small>{t('afterFinal')}</small>;
  }
}
