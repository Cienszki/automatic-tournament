'use client';

// One of the three on a podium: the hero, the number, the face with the name and the team.

import { useStats } from '../stats-context';
import { Crest, Face, Fit, Muted, Stand, To, usePlaces } from '../kit/parts';

type Props = { value: string; first: boolean } & ({ person: string; hero: number; team?: undefined } | { team: string; person?: undefined; hero?: undefined });

export function PodiumPlace({ person: id, team, hero, value, first }: Props) {
  const { person, club, clubOf } = useStats();
  const at = usePlaces();
  const p = person(id);
  const c = team ? club(team) : clubOf(id);
  return (
    <To to={team ? at.team(team) : at.player(id)} className="pod-place" data-first={first ? '' : undefined}>
      {team ? <span className="pod-crest stat-pop"><Crest club={c} size="var(--crest)" /></span>
        : <Stand hero={hero ?? 0} h="var(--tall)" wide={1.2} i={first ? 0 : 3} big={first} />}
      <span className="pod-value"><Fit text={value} max="var(--value)" min={12} className={first ? '!text-[color:var(--mark)] !leading-none' : '!leading-none'} /></span>
      <span className="pod-who">
        {p && <span className="pod-face"><Face person={p} size="var(--face)" large={first} /></span>}
        <span className="pod-name"><Fit text={(p ?? c)?.name ?? ''} max="var(--name)" className="stat-name" /><Muted className="pod-team">{p ? c?.name : ' '}</Muted></span>
      </span>
    </To>
  );
}
