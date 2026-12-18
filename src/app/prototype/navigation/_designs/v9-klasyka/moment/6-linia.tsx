'use client';

// 6 Linia: the least there can be. The moment is one line of type under the links row, in its size
// and weight, opened by the kicker the blocks below use and set off by one thin rule. The title,
// description and links take the whole width; nothing stands to their right.

import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { TeamCrest } from '../../../_shared/pieces/basics';
import { Countdown } from '../../../_shared/pieces/matches';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';

function Team({ side, dim, lit }: { side: Side; dim?: boolean; lit?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 min-w-0" style={{ opacity: dim ? 0.5 : 1, filter: dim ? 'grayscale(1)' : undefined, color: lit ? 'var(--mark)' : undefined }}>
      <TeamCrest team={side.team} size={24} /><span className="truncate">{side.name}</span>
    </span>
  );
}

function Act({ m }: { m: Moment }) {
  const action = useAction(m);
  if (!action) return null;
  const strong = (m.kind === 'live' && !!m.watch) || (m.kind === 'registration' && !m.mine);
  return strong
    ? <ActionLink action={action} className="inline-flex items-center gap-2 px-4 h-10 font-logik-extended-bold text-[12px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: 'var(--accent)', clipPath: CHAMFER }} />
    : <ActionLink action={action} className="v9-link inline-flex items-center min-h-[40px]" />;
}

function Body({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const game = useGameLine(m.kind === 'live' ? m.game : null);
  switch (m.kind) {
    case 'live': {
      const k = killsOf(m);
      return (
        <>
          <span className="wm6-kicker"><span className="wm6-dot nav-live-dot" aria-hidden />{t('start.live')}</span>
          <PlaceLink to={m.match.place} className="wm6-match"><Team side={m.a} lit={m.scoreA > m.scoreB} /><span className="wm6-num">{m.scoreA}:{m.scoreB}</span><Team side={m.b} lit={m.scoreB > m.scoreA} /></PlaceLink>
          <span className="wm6-quiet">{[game, k && `${W.kills} ${k.a}:${k.b}`, m.context].filter(Boolean).join(' · ')}</span>
          <Act m={m} />
          {m.watch && <PlaceLink to={m.match.place} className="v9-link inline-flex items-center min-h-[40px]">{t('start.details')}</PlaceLink>}
          {m.others.map((x) => (
            <PlaceLink key={x.id} to={x.place} className="wm6-quiet v9-link inline-flex items-center gap-1.5">
              {W.also}: {season.team(x.a)?.name} <b className="tabular-nums">{x.scoreA ?? 0}:{x.scoreB ?? 0}</b> {season.team(x.b)?.name}
            </PlaceLink>
          ))}
        </>
      );
    }
    case 'next':
      return (
        <>
          <span className="wm6-kicker">{t('start.next')}</span>
          <PlaceLink to={m.match.place} className="wm6-match"><Team side={m.a} /><span className="wm6-quiet">{W.vs}</span><Team side={m.b} /></PlaceLink>
          {m.at && <span className="wm6-num"><span className="capitalize">{m.at.weekdayLong}</span> {m.at.time}</span>}
          {m.at && <span className="wm6-quiet">{m.at.dateLong}, {m.until} · {m.context}</span>}
          <Act m={m} />
          {m.prep && <PlaceLink to={m.match.place} className="v9-link inline-flex items-center min-h-[40px]">{t('start.details')}</PlaceLink>}
        </>
      );
    case 'champion':
      return (
        <>
          <span className="wm6-kicker">{t('start.champion')}</span>
          <PlaceLink to={m.team.place} className="wm6-match wm6-num"><Team side={{ team: m.team, name: m.team.name }} lit /></PlaceLink>
          {m.final && m.opponent && <span className="wm6-quiet inline-flex items-center gap-2">{t('start.final', { score: m.score ?? '' })} · <Team side={{ team: m.opponent, name: m.opponent.name }} dim /></span>}
        </>
      );
    default: {
      const reg = m.kind === 'registration';
      const at = reg ? m.closesAt : m.drawAt;
      return (
        <>
          <span className="wm6-kicker">{reg ? t('start.registration') : t('start.draw')}</span>
          <Countdown to={reg ? m.closes : m.at} className="wm6-num" />
          <span className="wm6-quiet">{reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time })}</span>
          {m.teams.length > 0 && (
            <PlaceLink to={{ kind: 'teams' }} className="v9-link inline-flex items-center gap-2.5">
              <span className="flex -space-x-1.5">{m.teams.slice(-8).reverse().map((x) => <TeamCrest key={x.id} team={x} size={22} className="rounded-full" />)}</span>
              <span className="wm6-quiet">{t('start.in', { n: m.teams.length })}</span>
            </PlaceLink>
          )}
          <Act m={m} />
        </>
      );
    }
  }
}

function Line() {
  const m = useMoment();
  if (!m) return null;
  return <section className="wm6" aria-live="polite"><Body m={m} /></section>;
}

function Hero({ media, title, description, links }: HeroParts) {
  return (
    <>
      {media}
      <div className="min-w-0">{title}{description}{links}<Line /></div>
    </>
  );
}

export default defineMoment({ name: 'Linia', Hero });
