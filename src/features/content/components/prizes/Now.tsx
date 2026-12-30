// The end of a race's line: who has won the prize, or who stands closest to it now. Teams and
// players lead to their pages.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { hrefOf, type Place } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';
import { Winner } from '@/ui/Winner';
import type { Leader } from '../../domain/leaders';
import type { Linked, NamedPlayer, PrizeTeam, Standing } from '../../domain/race';
import { Avatar } from './Avatar';

interface To { base: string; place: Place | null; className?: string; children: ReactNode; label?: string; first?: boolean }
/** A place's link, or the same words without one (a player whose team is not known). */
function ToPlace({ base, place, label, first, ...rest }: To) {
  const own = { ...rest, 'data-tip': label, 'data-tip-tap': label ? '' : undefined, 'data-first': first ? '' : undefined };
  return place ? <Link href={hrefOf(base, place)} prefetch={false} aria-label={label} {...own} /> : <span {...own} />;
}
const teamPlace = (team: PrizeTeam): Place => ({ kind: 'team', id: team.slug });

const Crest = ({ team, size }: { team: PrizeTeam; size: number }) => (
  <span className="wy-crest" style={{ '--size': `${size}px` } as CSSProperties}><TeamLogo team={team} /></span>
);

function Leaders({ leaders, base }: { leaders: Linked<Leader>[]; base: string }) {
  return (
    <div className="wy-top">
      {leaders.map((x) => (
        <ToPlace key={x.playerId} base={base} place={x.to} className="wy-leader" first={x.first}>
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
        {teams.map((team) => <ToPlace key={team.id} base={base} place={teamPlace(team)} label={team.name}><Crest team={team} size={teams.length > 16 ? 30 : teams.length > 8 ? 34 : 46} /></ToPlace>)}
      </span>
      <small>{t('running', { n: teams.length, of })}</small>
    </>
  );
}

function Player({ player: { id, name, to, avatarUrl }, base }: { player: Linked<NamedPlayer>; base: string }) {
  const t = useTranslations('prizesPage');
  const shown = name ?? t('unknownPlayer', { id });
  return (
    <div className="wy-won">
      <ToPlace base={base} place={to} className="wy-holder"><Avatar name={shown} src={avatarUrl} size={54} /><span>{shown}</span></ToPlace>
    </div>
  );
}

/** `winner`: the line of the first place, whose team won the tournament. */
export function Now({ now, winner, base }: { now: Standing; winner: boolean; base: string }) {
  const t = useTranslations('prizesPage');
  switch (now.kind) {
    case 'won': return (
      <div className="wy-won" data-winner={winner ? '' : undefined}>
        {now.teams.map((team) => (
          <ToPlace key={team.id} base={base} place={teamPlace(team)} className="wy-holder"><Crest team={team} size={winner ? 104 : 54} />
            <span>{winner && <Winner>{t('winner')}</Winner>}<span className={winner ? 'wy-name font-logik-extended-bold' : 'wy-name'}>{team.name}</span></span>
          </ToPlace>
        ))}
      </div>
    );
    case 'running': return <Running teams={now.teams} of={now.of} base={base} />;
    case 'leaders': return <Leaders leaders={now.leaders} base={base} />;
    case 'player': return <Player player={now.player} base={base} />;
    case 'name': return <div className="wy-won"><span className="wy-holder"><span>{now.name}</span></span></div>;
    case 'open': return <small>{t('afterFinal')}</small>;
  }
}
