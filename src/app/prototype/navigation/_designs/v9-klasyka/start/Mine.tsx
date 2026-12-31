'use client';

// The member's own part of Start, for a player and a captain, in five versions (the picker's "Moja drużyna",
// `&x-mine=N`). All say the same few things, each with another one first: what is to be done and until when, the
// next rival, how the team and the visitor play. They stand on the page itself, in the theme's inks; the team's
// colour is only in a line or a bar, so every version works on a light page.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { HeroRender } from '@/components/stats-lab/kit';
import { rankPlayers } from '@/features/stats/domain/rank';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import { PlaceLink } from '../../../_shared/nav';
import { HeroWide, PlayerAvatar, TeamCrest } from '../../../_shared/pieces/basics';
import { Name } from '../../../_shared/pieces/matches';
import { RoleIcon } from '../../../_shared/pieces/team';
import type { Season, SeasonMatch } from '../../../_shared/season/season';
import { words } from '../../../_shared/season/time';
import type { Player, Team } from '../../../_shared/season/world';
import { MY_TEAM } from '../model';
import type { Moment } from '../moment/model';
import { useTasks } from '../tasks';
import { Area } from './Area';
import './mine.css';

export const MINE = ['Kolumny', 'Zadania', 'Pojedynek', 'Piątka', 'Droga'] as const;

const recordText = (r: { w: number; d: number; l: number }) => (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`);
const one = (n: number) => n.toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
type R = 'W' | 'D' | 'L';

interface Side { team: Team; rank: number | null; record: string | null; form: R[]; heroes: { heroId: number; games: number }[]; score: number | null }
interface Todo { key: string; text: string; due: string | null; late: boolean }
interface Mine {
  season: Season; us: Side; rival: Side | null; next: SeasonMatch | null;
  /** When the next match is; null when the first screen already says it. */
  when: string | null;
  /** Swiss rounds still to be paired. */
  rounds: string[];
  todo: Todo[]; hasTasks: boolean; five: Player[]; me: Player | null; myPlace: { place: number; of: number; value: number } | null;
  sideOf: (x: Team) => Side; scoreOf: (id: string) => number | null; heroOf: (id: string) => number;
}

function useMine(moment: Moment | null): Mine | null {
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
    const own = x.players.filter((p) => !p.substitute).flatMap((p) => value.get(p.id) ?? []);
    return {
      team: x, rank: season.phase === 'stage' && season.rankOf(x.id) < 999 ? season.rankOf(x.id) : null, record: season.drawn ? recordText(r) : null,
      form: season.matchesOf(x.id).filter((m) => m.status === 'done').sort((a, b) => a.end - b.end).slice(-5).flatMap((m) => season.resultFor(m, x.id) ?? []),
      heroes: season.hasStats ? (season.model.teamById.get(x.id)?.heroPicks ?? []).filter((h) => h.heroId).slice(0, 5) : [],
      score: own.length ? own.reduce((a, b) => a + b, 0) / own.length : null,
    };
  };
  const next = season.drawn ? season.nextOf(team.id) : null;
  const opp = next ? season.opponent(next, team.id) : null;
  const shown = moment?.kind === 'next' && moment.ours || moment?.kind === 'live' && next?.id === moment.match.id;
  const at = next?.at ? words(next.at, season.zone) : null;
  const same = scores.filter((r) => r.player.role === persona.player?.role);
  const i = same.findIndex((r) => r.player.id === persona.player?.id);
  return {
    season, us: sideOf(team), rival: opp ? sideOf(opp) : null, next,
    when: shown || !next ? null : at ? `${at.weekday} ${at.dateLong}, ${at.time}` : next.deadline ? t('band.playUntil', { date: words(next.deadline, season.zone).dateLong }) : t('hero.noTime'),
    rounds: season.drawn && season.phase === 'stage' ? season.units.filter((u) => u.pending !== undefined).map((u) => u.label) : [],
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
    myPlace: i < 0 ? null : { place: i + 1, of: same.length, value: same[i].value },
    sideOf, scoreOf: (id) => value.get(id) ?? null,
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

const Heroes = ({ list, n = 5, width = 74 }: { list: Side['heroes']; n?: number; width?: number }) => (list.length ? <span className="mn-heroes">{list.slice(0, n).map((h) => <span key={h.heroId}><HeroWide heroId={h.heroId} width={width} /><small>{h.games}×</small></span>)}</span> : null);

function Rival({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  const standing = useStanding();
  if (!m.rival) return null;
  return (
    <Area to={{ kind: 'prep', pair: [m.us.team.slug, m.rival.team.slug] }} label={t('band.rival')} className="mn-rival">
      <Head>{t('band.rival')}</Head>
      <span className="mn-row"><TeamCrest team={m.rival.team} size={56} /><span className="mn-head-text"><b>{m.rival.team.name}</b><span className="mn-sub">{standing(m.rival)}</span></span></span>
      {m.when && <span className="mn-sub mn-when">{m.when}</span>}
      <Heroes list={m.rival.heroes} />
    </Area>
  );
}

/** The squad with faces, for the time before there is anything to count. */
function Squad({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  return (
    <Area to={MY_TEAM} label={t('desk.squadTitle')} className="mn-squad">
      <Head>{t('desk.squadTitle')}</Head>
      <ul>{m.five.map((p) => <li key={p.id}><PlayerAvatar player={p} size={60} /><Name text={p.name} max={14} className="mn-player" /></li>)}</ul>
    </Area>
  );
}

function You({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  if (!m.myPlace || !m.me) return null;
  return (
    <Area to={m.me.place} label={t('band.you')} className="mn-you">
      <Head>{t('band.you')}</Head>
      <span className="mn-row"><span><b>{one(m.myPlace.value)}</b><small>{t('band.perGame')}</small></span><span><b>{m.myPlace.place}.</b><small>{t('band.onRole', { n: m.myPlace.of })}</small></span></span>
    </Area>
  );
}

// -- 1. Kolumny --------------------------------------------------------------------------------------

function Columns({ m }: { m: Mine }) {
  return <div className="mn-cols"><TeamHead m={m} /><Todos m={m} />{m.rival ? <Rival m={m} /> : !m.season.drawn ? <Squad m={m} /> : <You m={m} />}</div>;
}

// -- 2. Zadania: what is to be done, large -----------------------------------------------------------

function Tasks({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  return (
    <div className="mn-desk">
      <Todos m={m} title={t('band.todoN', { n: m.todo.length })} />
      <div className="mn-desk-side"><TeamHead m={m} size={72} />{m.rival ? <Rival m={m} /> : !m.season.drawn ? <Squad m={m} /> : <You m={m} />}</div>
    </div>
  );
}

// -- 3. Pojedynek: the two teams against each other --------------------------------------------------

/** Against the next rival; before it is known, against an empty place; when all is played, the last rival. */
function Duel({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  const { us, season } = m;
  const last = !m.next && !m.rounds.length ? season.lastOf(us.team.id) : null;
  const lastTeam = last ? season.opponent(last, us.team.id) : null;
  const rival = m.rival ?? (lastTeam ? m.sideOf(lastTeam) : null);
  const under = m.rival ? m.when : last && lastTeam ? t('band.lastRival', { score: last.a === us.team.id ? `${last.scoreA}:${last.scoreB}` : `${last.scoreB}:${last.scoreA}` }) : null;
  const better = (a: number | null, b: number | null | undefined, low = false) => (a === null || b === null || b === undefined || a === b ? null : (low ? a < b : a > b) ? 'a' : 'b');
  const rows: [string, React.ReactNode, React.ReactNode, 'a' | 'b' | null][] = [];
  if (us.rank && (!rival || rival.rank)) rows.push([t('band.cmp.place'), `${us.rank}.`, `${rival?.rank}.`, better(us.rank, rival?.rank, true)]);
  if (us.record) rows.push([t('band.cmp.record'), us.record, rival?.record, null]);
  if (us.form.length || rival?.form.length) rows.push([t('band.cmp.form'), <Form key="a" results={us.form} />, rival && <Form key="b" results={rival.form} />, null]);
  if (us.score !== null && (!rival || rival.score !== null)) rows.push([t('band.cmp.score'), one(us.score), rival && one(rival.score!), better(us.score, rival?.score)]);
  if (!season.drawn && us.team.totalMmr > 0) rows.push([t('band.cmp.mmr'), us.team.totalMmr.toLocaleString('pl-PL'), null, null]);
  const side = (s: Side) => (
    <span className="mn-duel-side">
      <TeamCrest team={s.team} size={120} />
      <Name text={s.team.name} max={30} className="font-logik-extended-bold mn-name" />
      {s.heroes.length ? <Heroes list={s.heroes} n={4} width={68} /> : <span className="mn-faces">{s.team.players.filter((p) => !p.substitute).slice(0, 5).map((p) => <PlayerAvatar key={p.id} player={p} size={36} />)}</span>}
    </span>
  );
  return (
    <div className="mn-duel-wrap">
      <Area to={rival ? { kind: 'prep', pair: [us.team.slug, rival.team.slug] } : MY_TEAM} label={rival ? rival.team.name : us.team.name} className="mn-duel">
        {side(us)}
        <span className="mn-cmp" data-alone={rival ? undefined : ''}>
          {rows.map(([label, a, b, win]) => <span key={label}><b data-win={win === 'a' ? '' : undefined}>{a}</b><small>{label}</small>{rival && <b data-win={win === 'b' ? '' : undefined}>{b}</b>}</span>)}
          {under && <span className="mn-sub mn-when">{under}</span>}
        </span>
        {rival ? side(rival) : (
          <span className="mn-duel-side">
            <span aria-hidden className="mn-unknown font-logik-extended-bold">?</span>
            <Name text={m.rounds[0] ?? t('band.rivalUnknown')} max={30} className="font-logik-extended-bold mn-name" />
            <span className="mn-sub">{m.rounds.length ? t('desk.pairsLater') : t('band.rivalAtStart')}</span>
          </span>
        )}
      </Area>
      <Todos m={m} />
    </div>
  );
}

// -- 4. Piątka: the five with the heroes they play most ----------------------------------------------

function Five({ m }: { m: Mine }) {
  const t = useTranslations('v9');
  if (!m.season.hasStats || !m.five.some((p) => m.heroOf(p.id))) return <Columns m={m} />;
  return (
    <div className="mn-five-wrap">
      <Area to={MY_TEAM} label={m.us.team.name} className="mn-five">
        {m.five.map((p) => {
          const hero = m.heroOf(p.id);
          const score = m.scoreOf(p.id);
          return (
            <span key={p.id} data-me={p.id === m.me?.id ? '' : undefined}>
              {hero > 0 ? <span className="mn-five-hero" aria-hidden><span><HeroRender heroId={hero} sizes="300px" style={{ objectPosition: '50% 0' }} /></span></span> : <span className="mn-five-hero mn-five-none" aria-hidden><PlayerAvatar player={p} size={120} /></span>}
              <span className="mn-five-name"><RoleIcon role={p.role} className="w-[18px] h-[18px] shrink-0" /><Name text={p.name} max={17} className="mn-player" /></span>
              {score !== null && <b className="font-logik-extended-bold">{one(score)}</b>}
            </span>
          );
        })}
        <span className="mn-sub mn-five-foot">{t('band.perGameLong')}</span>
      </Area>
      <div className="mn-five-side"><TeamHead m={m} size={72} /><Todos m={m} /></div>
    </div>
  );
}

// -- 5. Droga: the team's matches as one road --------------------------------------------------------

function Road({ m }: { m: Mine }) {
  const { season, us } = m;
  const all = season.matchesOf(us.team.id).filter((x) => x.status === 'done' || (x.a && x.b)).sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity));
  // Before the first pairs are known the road starts from the squad.
  if (!all.length && !m.rounds.length) return <div className="mn-road-wrap"><Squad m={m} /><div className="mn-desk"><Todos m={m} /><TeamHead m={m} size={84} /></div></div>;
  const at = m.next ? all.findIndex((x) => x.id === m.next!.id) : all.length - 1;
  const from = Math.max(0, Math.min(at - 5, all.length + m.rounds.length - 8));
  const list = all.slice(from, from + 8);
  const later = m.rounds.slice(0, 8 - list.length);
  return (
    <div className="mn-road-wrap" style={{ ['--c' as string]: teamColor(us.team) }}>
      <ol className="mn-road" style={{ ['--n' as string]: list.length + later.length }}>
        {list.map((x) => {
          const opp = season.opponent(x, us.team.id);
          const mine = x.a === us.team.id;
          const res = season.resultFor(x, us.team.id);
          const isNext = x.id === m.next?.id;
          const w = x.at ? words(x.at, season.zone) : null;
          return (
            <li key={x.id} data-r={res ?? undefined} data-next={isNext ? '' : undefined}>
              <PlaceLink to={x.place} className="sb-door">
                <span className="mn-road-crest"><TeamCrest team={opp} size={isNext ? 84 : 56} /></span>
                <i aria-hidden />
                <b className="font-logik-extended-bold">{x.scoreA !== null ? `${mine ? x.scoreA : x.scoreB}:${mine ? x.scoreB : x.scoreA}` : w ? w.time : '\u00a0'}</b>
                <Name text={opp?.name ?? ''} max={14} className="mn-player" />
                {!res && w && <small>{w.weekday} {w.dateShort}</small>}
              </PlaceLink>
            </li>
          );
        })}
        {later.map((x) => <li key={x}><span className="mn-road-later"><span className="mn-road-crest"><span className="mn-unknown font-logik-extended-bold">?</span></span><i aria-hidden /><b>{'\u00a0'}</b><Name text={x} max={14} className="mn-player" /></span></li>)}
      </ol>
      <div className="mn-cols"><TeamHead m={m} size={84} /><Todos m={m} /><You m={m} /></div>
    </div>
  );
}

export function MyTeamBand({ n, moment }: { n: number; moment: Moment | null }) {
  const t = useTranslations('v9');
  const m = useMine(moment);
  if (!m) return null;
  const V = [Columns, Tasks, Duel, Five, Road][n - 1] ?? Columns;
  return <section className="mn" aria-label={t('phone.words.myteam')}><V m={m} /></section>;
}
