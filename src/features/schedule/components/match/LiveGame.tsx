// The game being played, beside the ones that are over: Dota tells its numbers only at the end, so
// it says who plays, in the same order of roles as the games before it.

import { ArrowRightLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { liveGame } from '../../domain/live';
import type { GameDetail, RosterPlayer } from '../../domain/match-detail';
import type { MatchWindow } from '../../domain/match-window';
import { SIDES, type Side } from '../../domain/season';
import { five } from './Lineups';
import { Crest, playerPlace, ToPlace } from './parts';
import { Face } from './pictures';

/** The number of the game on now, when its result is not in yet and another game's is. */
export function gameOn({ m }: MatchWindow, over: readonly GameDetail[]): number | null {
  const n = liveGame(m);
  return m.status === 'live' && over.length > 0 && over.every((g) => g.number < n) ? n : null;
}

export function Now() {
  const t = useTranslations('match');
  return <span className="mx-now"><span aria-hidden className="site-live-dot" />{t('now')}</span>;
}

function PlayerNow({ w, team, p, n }: { w: MatchWindow; team: string; p: RosterPlayer; n: number }) {
  const t = useTranslations('match');
  const standin = p.standins.find((s) => !s.games.length || s.games.includes(n));
  const who = standin ?? p;
  return (
    <li className="mx-row mx-row-now">
      <Face name={who.nickname} src={who.avatarUrl} />
      <span className="mx-who">
        <span className="mx-nick">
          <ToPlace view={w.view} to={standin ? null : playerPlace(w, team, p.slug)}>{who.nickname}</ToPlace>
          {standin && <ArrowRightLeft className="mx-swap" aria-hidden />}
        </span>
        <span className="mx-sub" data-instead={standin ? '' : undefined}>{standin ? t('replaces', { name: p.nickname }) : p.position && t(`positions.${p.position}`)}</span>
      </span>
    </li>
  );
}

function TeamNow({ w, side, n }: { w: MatchWindow; side: Side; n: number }) {
  const id = w.m[side] ?? '';
  const team = w.view.season.teams.get(id);
  return (
    <div className="mx-half">
      <div className="mx-band"><Crest team={team} className="mx-tiny" /><span className="mx-band-words"><span className="mx-team">{team?.name}</span></span></div>
      <ul className="mx-five">{five(w.detail.rosters[id] ?? []).map((p) => <PlayerNow key={p.nickname} w={w} team={id} p={p} n={n} />)}</ul>
    </div>
  );
}

export function LiveColumn({ w, n }: { w: MatchWindow; n: number }) {
  const t = useTranslations('match');
  return (
    <>
      <header className="mx-ghead mx-ghead-now"><span className="mx-gname">{t('game', { n })}</span><span className="mx-gmid"><Now /></span><span /></header>
      <div className="mx-halves">{SIDES.map((s) => <TeamNow key={s} w={w} side={s} n={n} />)}</div>
    </>
  );
}
