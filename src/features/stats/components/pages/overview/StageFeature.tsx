'use client';

// Two stages of one shape, a whole hero and its number: Rankingi (one position at a time, its best player
// and the next ones) and Rekordy (one record at a time, with the match it fell in).

import { useLocale, useTimeZone } from 'next-intl';
import type { ReactNode } from 'react';
import { formatDay } from '@/platform/format/dates';
import { metric } from '../../../domain/metrics';
import { TEAMS } from '../../../domain/views/rankings';
import { useStatistic, useStats, useWords } from '../../stats-context';
import { roleKey } from '../../kit/Fan';
import { Crest, Face, Muted, Stand, To, usePlaces } from '../../kit/parts';
import { after, Big, Kicker, reaching, StageHead, Turns, useTurn, type StageProps } from './pieces';

/** The number, its name above it and whose it is under it; the hero stands at the right. */
export function Feature({ kind, hero, next, crest, title, value, children }: { kind: 'rank' | 'record' | 'past'; hero: number; /** Who stands there after this one. */ next: number; crest?: ReactNode; title: string; value: string; children: ReactNode }) {
  return (
    <>
      <div className="feat-hero" data-kind={kind}>{crest ?? <Stand hero={hero} next={next} h="100%" big lazy wide={1} />}</div>
      <div className="feat" data-kind={kind}>
        <div className="feat-in stat-up">
          <span className="feat-title"><Big text={title} min={14} /></span>
          <span className="feat-value"><Big text={value} className="!text-[color:var(--mark)] !leading-none" /></span>
          {children}
        </div>
      </div>
    </>
  );
}

export function StageRankings({ view, held, slim }: StageProps) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const { person, club, clubOf, hero: heroName } = useStats();
  const list = view.ranks;
  const [i, pick] = useTurn('rankings', list.length, held);
  const heroOf = (id: string) => person(id)?.hero ?? 0;
  const heroes = list.map((l) => (l.key === TEAMS ? 0 : heroOf(l.rows[0].id)));
  const { key, rows: [top, ...rest] } = list[i];
  const teams = key === TEAMS;
  const titleOf = (k: string) => (k === TEAMS ? t('teams') : s(`role.${roleKey(k)}`));
  const nameOf = (id: string) => (teams ? club(id) : person(id))?.name ?? '';
  const to = (id: string) => (teams ? at.team(id) : at.player(id));
  const hero = teams ? 0 : heroOf(top.id);
  return (
    <>
      <StageHead page="rankingi" link={t('overview.to.rankings')} slim={slim}><Kicker>{t('overview.perGame')}</Kicker></StageHead>
      <Feature key={key} kind="rank" hero={hero} next={after(heroes, i)} crest={teams ? <span className="feat-crest stat-pop"><Crest club={club(top.id)} size="var(--crest)" /></span> : undefined} title={titleOf(key)} value={top.points.toFixed(1)}>
        <To to={to(top.id)} className="feat-who">
          {!teams && <Face person={person(top.id)} size="var(--face)" large />}
          <span className="flex-1 min-w-0">
            <span className="feat-name"><Big text={nameOf(top.id)} className="stat-name" /></span>
            {!teams && <span className="block text-[15px] leading-snug">{clubOf(top.id)?.name}{hero > 0 && <Muted className="block">{t('overview.plays', { hero: heroName(hero) })}</Muted>}</span>}
          </span>
        </To>
        <ol className="feat-next">
          {rest.map((r, k) => (
            <li key={r.id}>
              <To to={to(r.id)}>
                <span className="feat-place">{t('placeShort', { place: k + 2 })}</span>
                {teams ? <Crest club={club(r.id)} size="var(--small)" /> : <Face person={person(r.id)} size="var(--small)" />}
                <span className="flex-1 min-w-0 text-[16px]"><Big text={nameOf(r.id)} min={9} className="stat-name !text-[color:var(--ink)]" /></span>
                <b className="font-logik-extended-bold">{r.points.toFixed(1)}</b>
              </To>
            </li>
          ))}
        </ol>
      </Feature>
      <Turns items={list.map((l) => ({ key: l.key, label: titleOf(l.key), value: l.rows[0].points.toFixed(1) }))} on={i} pick={pick} reach={reaching(heroes, 1080)} />
    </>
  );
}

export function StageRecords({ view, held, slim }: StageProps) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const [locale, timeZone] = [useLocale(), useTimeZone() ?? 'Europe/Warsaw'];
  const { person, club, hero } = useStats();
  const list = view.records;
  const [i, pick] = useTurn('records', list.length, held);
  const r = list[i];
  if (!r) return null;
  const { best, key } = r;
  const rival = club(best.rival);
  const line = [best.hero ? hero(best.hero) : null, rival && t('overview.against', { team: rival.name }), formatDay(best.at, 'short', { locale, timeZone })].filter(Boolean).join(' · ');
  return (
    <>
      <StageHead page="rekordy" link={t('overview.to.records')} slim={slim} />
      <Feature key={key} kind="record" hero={best.hero} next={after(list, i).best.hero} title={s(`name.${key}`)} value={metric(key).fmt(best.value)}>
        <To to={at.player(best.player)} className="feat-who">
          <Face person={person(best.player)} size="var(--face)" large />
          <span className="flex-1 min-w-0"><span className="feat-name"><Big text={person(best.player)?.name ?? ''} className="stat-name" /></span><span className="block text-[16px]">{club(best.team)?.name}</span></span>
        </To>
        <To to={at.match(best.match)} className="feat-match"><Muted className="stat-name">{line}</Muted></To>
      </Feature>
      <Turns items={list.map((x) => ({ key: x.key, label: s(`name.${x.key}`), value: metric(x.key).fmt(x.best.value) }))} on={i} pick={pick} reach={reaching(list.map((x) => x.best.hero), 1080)} />
    </>
  );
}
