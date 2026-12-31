'use client';

// The member's own part of Start, for a player and a captain: the team's five as the heroes they play most, whole
// figures in one line with the best player in the middle, and beside them the team and what is to be done.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { rankPlayers } from '@/features/stats/domain/rank';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { PlayerAvatar, TeamCrest } from '../../../_shared/pieces/basics';
import { Name } from '../../../_shared/pieces/matches';
import { RoleIcon } from '../../../_shared/pieces/team';
import type { Season } from '../../../_shared/season/season';
import { words } from '../../../_shared/season/time';
import type { Player, Team } from '../../../_shared/season/world';
import { MY_TEAM } from '../model';
import { useTasks } from '../tasks';
import { Area } from './Area';
import { Figure, figureRatio } from './Figure';
import './mine.css';

const recordText = (r: { w: number; d: number; l: number }) => (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`);
const one = (n: number) => n.toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
type R = 'W' | 'D' | 'L';

interface Side { team: Team; rank: number | null; record: string | null; form: R[] }
interface Todo { key: string; text: string; due: string | null; late: boolean }
interface Mine { us: Side; todo: Todo[]; hasTasks: boolean; five: Player[]; me: Player | null; scoreOf: (id: string) => number | null; heroOf: (id: string) => number }

function useMine(): Mine | null {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const tasks = useTasks();
  const scores = useMemo(() => (season.hasStats ? rankPlayers(season.model, 'score', 'avg', 1).filter((r) => Number.isFinite(r.value)) : []), [season]);
  const team = persona.team;
  if (!team) return null;
  const value = new Map(scores.map((r) => [r.player.id, r.value]));
  const sideOf = (x: Team): Side => {
    const r = season.recordOfTeam(x.id);
    return {
      team: x, rank: season.phase === 'stage' && season.rankOf(x.id) < 999 ? season.rankOf(x.id) : null, record: season.drawn ? recordText(r) : null,
      form: season.matchesOf(x.id).filter((m) => m.status === 'done').sort((a, b) => a.end - b.end).slice(-5).flatMap((m) => season.resultFor(m, x.id) ?? []),
    };
  };
  return {
    us: sideOf(team),
    todo: tasks.list.filter((x) => !x.done).slice(0, 4).map((x) => {
      const d = x.due ? words(x.due, season.zone) : null;
      const late = !!x.due && x.due < now;
      return {
        key: `${x.id}${x.match?.id ?? ''}`, late, due: late ? t('desk.late') : d ? t('desk.due', { day: d.weekday, date: d.dateLong, time: d.time }) : null,
        text: x.id === 'roster' && !x.match ? t('desk.rosterRound', { round: x.round ?? '' }) : x.id === 'availability' || x.id === 'squad' ? t(`desk.${x.id}`)
          : t(`desk.${x.id}`, { team: (x.match && season.opponent(x.match, team.id)?.name) ?? '' }),
      };
    }),
    hasTasks: tasks.list.length > 0, five: team.players.filter((p) => !p.substitute).slice(0, 5), me: persona.player,
    scoreOf: (id) => value.get(id) ?? null,
    heroOf: (id) => (season.hasStats ? season.model.playerById.get(id)?.heroes.find((h) => h.heroId)?.heroId : 0) ?? 0,
  };
}

// -- The pieces they share ---------------------------------------------------------------------------

function Form({ results }: { results: R[] }) {
  const LETTER = { W: ['W', 'wygrana'], D: ['R', 'remis'], L: ['P', 'porażka'] } as const;
  return results.length ? <span className="mn-form">{results.map((x, i) => <i key={i} data-r={x} title={LETTER[x][1]}>{LETTER[x][0]}</i>)}</span> : null;
}

/** "3. miejsce · 4–1–1". */
function useStanding() {
  const t = useTranslations('v9');
  return (s: Side) => [s.rank ? t('band.place', { n: s.rank }) : null, s.record].filter(Boolean).join(' · ');
}

function TeamHead({ m, size = 104 }: { m: Mine; size?: number }) {
  const standing = useStanding();
  return (
    <Area to={MY_TEAM} label={m.us.team.name} className="mn-head">
      <TeamCrest team={m.us.team} size={size} />
      <span className="mn-head-text"><Name text={m.us.team.name} max={30} className="font-logik-extended-bold mn-name" /><span className="mn-sub">{standing(m.us)}</span><Form results={m.us.form} /></span>
    </Area>
  );
}

const Head = ({ children }: { children: React.ReactNode }) => <p className="sb-ask font-logik-extended-bold">{children}</p>;

function Todos({ m, title }: { m: Mine; title?: string }) {
  const t = useTranslations('v9');
  if (!m.hasTasks) return null;
  return (
    <Area to={MY_TEAM} label={t('band.todo')} className="mn-todos">
      <Head>{m.todo.length ? title ?? t('band.todo') : t('desk.allDone')}</Head>
      <ul>{m.todo.map((x) => <li key={x.key}><span>{x.text}</span>{x.due && <small data-late={x.late ? '' : undefined}>{x.due}</small>}</li>)}</ul>
    </Area>
  );
}

// -- The five: each with the hero they play most ------------------------------------------------------

/** Fourth, second, best, third, fifth by points: where each stands (percent), how wide and tall, how far back. */
const LINEUP = [
  { n: 3, x: 10, w: 25, h: 66, z: 1 }, { n: 1, x: 29, w: 29, h: 82, z: 2 }, { n: 0, x: 50, w: 34, h: 100, z: 3 }, { n: 2, x: 71, w: 29, h: 82, z: 2 }, { n: 4, x: 90, w: 25, h: 66, z: 1 },
] as const;

/** How far past its own place a figure may reach, over its neighbours. */
const WIDE = 1.12;

export function MyTeamBand() {
  const t = useTranslations('v9');
  const m = useMine();
  if (!m) return null;
  const played = m.five.some((p) => m.heroOf(p.id));
  // Before the first game nobody has a hero or points: the faces stand in a row, by position.
  const five = played ? [...m.five].sort((a, b) => (m.scoreOf(b.id) ?? -1) - (m.scoreOf(a.id) ?? -1)) : m.five;
  // The row is as tall as its tallest figure: a wide hero runs out of width long before the row's full height.
  const tallest = LINEUP.flatMap((spot) => { const hero = five[spot.n] ? m.heroOf(five[spot.n].id) : 0; return hero ? [`min(var(--up) * ${spot.h / 100}, ${(spot.w * WIDE * figureRatio(hero)).toFixed(1)}cqw)`] : []; });
  return (
    <section className="mn" aria-label={t('phone.words.myteam')}>
      <div className="mn-wrap">
        <Area to={MY_TEAM} label={m.us.team.name} className="mn-five">
          <span className="mn-line" data-faces={played ? undefined : ''} style={tallest.length ? { height: `calc(max(${tallest.join(', ')}) + var(--foot))` } : undefined}>
            {(played ? LINEUP : LINEUP.map((spot, n) => ({ ...spot, n, h: 100, w: 18, z: 1 }))).map((spot) => {
              const p = five[spot.n];
              if (!p) return null;
              const hero = m.heroOf(p.id);
              const score = m.scoreOf(p.id);
              const first = played && spot.n === 0;
              return (
                <span key={p.id} className="mn-one" data-first={first ? '' : undefined} data-me={p.id === m.me?.id ? '' : undefined} style={{ ['--x' as string]: `${spot.x}%`, ['--w' as string]: `${spot.w}%`, ['--h' as string]: spot.h / 100, zIndex: spot.z }}>
                  <span className="mn-stand" data-hero={hero ? '' : undefined}>{hero ? <Figure heroId={hero} wide={WIDE} w={first ? 1080 : 640} /> : <PlayerAvatar player={p} size={played ? 96 : 128} />}</span>
                  <span className="mn-foot">
                    {score !== null && <b className="font-logik-extended-bold">{one(score)}</b>}
                    <Name text={p.name} max={first ? 21 : 17} className="mn-player" />
                    <span className="mn-role"><RoleIcon role={p.role} className="w-[17px] h-[17px]" /></span>
                  </span>
                </span>
              );
            })}
          </span>
          {played && <span className="mn-sub mn-five-foot">{t('band.perGameLong')}</span>}
        </Area>
        <div className="mn-side"><TeamHead m={m} size={84} /><Todos m={m} /></div>
      </div>
    </section>
  );
}
