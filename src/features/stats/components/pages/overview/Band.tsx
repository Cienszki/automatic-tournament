'use client';

// The band along the bottom of Przegląd: what the last round or week changed, the visitor's own numbers
// (once the page knows who they are) and the way into the match preparation.

import type { ReactNode } from 'react';
import type { Place } from '@/features/site';
import { useFrame } from '@/features/site/frame';
import { metric } from '../../../domain/metrics';
import { playsRounds } from '../../../domain/pages';
import type { LastPart, OverviewView, OwnNumbers } from '../../../domain/views/overview';
import { useStatistic, useStats, useWords } from '../../stats-context';
import { roleKey } from '../../kit/Fan';
import { Crest, Face, H, Muted, Stand, To, usePlaces } from '../../kit/parts';
import { Big } from './pieces';
import { Radar } from './Radar';
import './band.css';

/** One fact: a picture, its number and whom it is about. */
function Fact({ to, picture, value, line, name }: { to: Place | null; picture: ReactNode; value: string; line: string; name: string }) {
  return (
    <To to={to} className="fact">
      {picture}
      <span className="flex-1 min-w-0">
        <Muted className="fact-line">{line}</Muted>
        <span className="fact-value"><Big text={value} min={16} /></span>
        <span className="block text-[17px]"><Big text={name} min={9} lines={2} className="stat-name" /></span>
      </span>
    </To>
  );
}
/** A whole hero on the band's floor. */
const Whole = ({ hero }: { hero: number }) => <span className="fact-hero"><Stand hero={hero} h="100%" wide={1.12} lazy /></span>;

function Facts({ last: { record, climb, ban } }: { last: LastPart }) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const { person, club, hero } = useStats();
  return (
    <div className="ov-facts">
      {record && <Fact to={at.page('rekordy')} picture={record.best.hero ? <Whole hero={record.best.hero} /> : <Face person={person(record.best.player)} size={72} />} value={metric(record.key).fmt(record.best.value)} line={t('overview.newRecord', { statistic: s(`name.${record.key}`).toLowerCase() })} name={person(record.best.player)?.name ?? ''} />}
      {climb && <Fact to={at.team(climb.team) ?? at.page('elo')} picture={<Crest club={club(climb.team)} size={80} />} value={`+${climb.gain}`} line={t('overview.climb')} name={club(climb.team)?.name ?? ''} />}
      {ban && <Fact to={at.page('bohaterowie')} picture={<Whole hero={ban.hero} />} value={`${ban.bans}×`} line={t('overview.banned')} name={hero(ban.hero)} />}
    </div>
  );
}

function Own({ id, own }: { id: string; own: OwnNumbers }) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const p = useStats().person(id);
  return (
    <To to={at.player(id)} className="fact">
      <Face person={p} size="var(--own)" ring="var(--accent)" large />
      <span className="flex-1 min-w-0">
        <Muted className="fact-line own-role">{p?.role ? s(`role.${roleKey(p.role)}`) : ''}</Muted>
        {own.place && <span className="own-place"><b className="font-logik-extended-bold">{t('placeShort', { place: own.place })}</b><Muted>{t('overview.ofPlayers', { n: own.of })}</Muted></span>}
        {own.best && <span className="own-best"><Muted>{s(`name.${own.best.key}`).toLowerCase()}:</Muted> <b className="font-logik-extended-bold">{metric(own.best.key).fmt(own.best.value)}</b><Muted>, {t('overview.recordPlace', { n: own.best.place })}</Muted></span>}
      </span>
    </To>
  );
}

export function Band({ view: { last, own, radar }, slim }: { view: OverviewView; slim?: boolean }) {
  const t = useWords();
  const { format } = useStats();
  const { visitor } = useFrame();
  const id = visitor.steamId ?? '';
  const mine = own[id];
  if (!last) return null;
  const since = t(`overview.since.${last.key === 'po' ? 'playoffs' : format === 'league' ? 'matchday' : playsRounds(format) ? 'round' : 'week'}`);
  if (slim) {
    return (
      <div className="flex flex-col gap-10">
        <section><h2 className="sc-title">{since}</h2><Facts last={last} /></section>
        {mine && <section><h2 className="sc-title">{t('overview.you')}</h2><div className="mt-4"><Own id={id} own={mine} /></div></section>}
        <section><h2 className="sc-title">{t('overview.prep.title')}</h2><Radar radar={radar} slim /></section>
      </div>
    );
  }
  return (
    <div className="band" data-own={mine ? '' : undefined}>
      <section><H>{since}</H><Facts last={last} /></section>
      {mine && <section className="stat-up"><H>{t('overview.you')}</H><Own id={id} own={mine} /></section>}
      <section><Radar radar={radar} /></section>
    </div>
  );
}
