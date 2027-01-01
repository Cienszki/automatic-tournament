'use client';

// The member's own part of Start, for a player and a captain: the team's five as the heroes they play most,
// whole figures in one line with the best player in the middle, and beside them the team and what waits for
// its captain. Asked for after the page is shown, when the browser knows whose team it is.

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, type CSSProperties } from 'react';
import { useFrame } from '@/features/site/frame';
import { HeroFigure, heroRenderOf } from '@/ui/hero-figure';
import type { MemberPlayer, MemberTeam } from '../domain/member';
import type { StartTeam } from '../domain/teams';
import { lineup } from '../domain/visitor';
import { Area, Avatar, Crest, Line, Name, Role, vars } from './parts';
import { useStart } from './start-context';
import './member.css';

function useMemberTeam(tournamentId: string, team: string): MemberTeam | null {
  const [found, setFound] = useState<MemberTeam | null>(null);
  useEffect(() => {
    let stop = false;
    void fetch(`/api/v1/start/team?tournamentId=${encodeURIComponent(tournamentId)}&teamId=${encodeURIComponent(team)}`)
      .then((r) => (r.ok ? (r.json() as Promise<MemberTeam>) : null)).then((x) => { if (!stop) setFound(x); }).catch(() => {}); // Offline: the page is whole without it.
    return () => { stop = true; };
  }, [tournamentId, team]);
  return found?.id === team ? found : null;
}

/** Fourth, second, best, third, fifth by points: where each stands (percent), how wide and tall, how far back. */
const LINEUP = [
  { n: 3, x: 10, w: 25, h: 66, z: 1 }, { n: 1, x: 29, w: 29, h: 82, z: 2 }, { n: 0, x: 50, w: 34, h: 100, z: 3 }, { n: 2, x: 71, w: 29, h: 82, z: 2 }, { n: 4, x: 90, w: 25, h: 66, z: 1 },
] as const;
/** Before the first game: five faces in a row. */
const FACES = LINEUP.map(({ x }, n) => ({ n, x, w: 18, h: 100, z: 1 }));

/** How far past its own place a figure may reach, over its neighbours. */
const WIDE = 1.12;

/** How tall a figure is for its width. */
function figureRatio(hero: number): number {
  const r = heroRenderOf(hero);
  return r ? (r.bottom - r.top) / ((r.right - r.left) * r.ratio) : 1;
}

function Five({ team, five, me }: { team: StartTeam; five: MemberPlayer[]; me: string | null }) {
  const t = useTranslations('start.mine');
  const points = new Intl.NumberFormat(useLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const { played, order } = lineup(five);
  const spots = played ? LINEUP : FACES;
  // The row is as tall as its tallest figure: a wide hero runs out of width long before the row's full height.
  const tallest = LINEUP.flatMap((spot) => { const hero = order[spot.n]?.hero; return hero ? [`min(var(--up) * ${spot.h / 100}, ${(spot.w * WIDE * figureRatio(hero)).toFixed(1)}cqw)`] : []; });
  const height: CSSProperties | undefined = tallest.length ? { height: `calc(max(${tallest.join(', ')}) + var(--foot))` } : undefined;
  return (
    <Area to={{ kind: 'my-team' }} label={team.name} className="mine-five">
      <span className="mine-line" data-faces={played ? undefined : ''} style={height}>
        {spots.map((spot, i) => {
          const p = order[spot.n];
          if (!p) return null;
          const first = played && spot.n === 0;
          return (
            <span key={p.id} className="mine-one" data-first={first ? '' : undefined} data-me={me && p.steamId === me ? '' : undefined} style={{ ...vars({ '--x': `${spot.x}%`, '--w': `${spot.w}%`, '--h': spot.h / 100, '--i': i }), zIndex: spot.z }}>
              <span className="mine-stand" data-hero={p.hero ? '' : undefined}>{p.hero ? <HeroFigure heroId={p.hero} wide={WIDE} width={first ? 1080 : 640} lead={first} shadow /> : <Avatar player={p} size={played ? 96 : 128} />}</span>
              <span className="mine-foot">
                {p.points !== null && <b className="font-logik-extended-bold">{points.format(p.points)}</b>}
                <Line text={p.name} em={p.em} max={first ? 21 : 17} className="mine-player" />
                <span className="mine-role"><Role role={p.role} className="h-[17px] w-[17px]" /></span>
              </span>
            </span>
          );
        })}
      </span>
      {played && <span className="mine-sub mine-five-foot">{t('perGame')}</span>}
    </Area>
  );
}

function Side({ team, member }: { team: StartTeam; member: MemberTeam }) {
  const t = useTranslations('start');
  const { visitor } = useFrame();
  const { teamOf } = useStart();
  const { place, record, form } = member;
  const todo = (visitor.places.team?.asked ?? []).flatMap((id) => teamOf(id)?.name ?? []);
  return (
    <div className="mine-side">
      <Area to={{ kind: 'my-team' }} label={team.name} className="mine-head">
        <Crest team={team} size={84} />
        <span className="mine-head-text">
          <Name text={team.name} one={team.fit.line} two={team.fit.title} max={30} className="mine-name font-logik-extended-bold" />
          <span className="mine-sub">{[place !== null && t('place', { n: place }), record].filter(Boolean).join(' · ')}</span>
          {form.length > 0 && <span className="mine-form">{form.map((r, i) => <i key={i} data-r={r} data-tip={t(`mine.${r}`)}>{t(`mine.letters.${r}`)}</i>)}</span>}
        </span>
      </Area>
      {todo.length > 0 && (
        <Area to={{ kind: 'my-team' }} label={t('mine.todo')} className="mine-todos">
          <p className="band-ask font-logik-extended-bold">{t('mine.todo')}</p>
          <ul>{todo.map((rival, i) => <li key={i}>{t('mine.confirmTime', { team: rival })}</li>)}</ul>
        </Area>
      )}
    </div>
  );
}

export function MemberBand({ team }: { team: StartTeam }) {
  const t = useTranslations('start.mine');
  const { data, visitor } = useFrame();
  const member = useMemberTeam(data.tournamentId, team.id);
  if (!member) return null;
  return (
    <section className="mine" aria-label={t('title')}>
      <div className="mine-wrap"><Five team={team} five={member.five} me={visitor.steamId} /><Side team={team} member={member} /></div>
    </section>
  );
}

