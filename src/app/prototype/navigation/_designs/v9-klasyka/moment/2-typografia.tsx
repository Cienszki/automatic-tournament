'use client';

// 2 Typografia: no card. The moment is set as type on the hero, a second column that answers the
// title: the same kicker as the blocks below, a line in the title's face and size, a sentence in the
// description's colour behind the same accent rule, and links in the links row's style.

import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { FitText, TeamCrest } from '../../../_shared/pieces/basics';
import { Countdown } from '../../../_shared/pieces/matches';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';

function Kicker({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return <div className="wm2-kicker">{live && <span className="wm2-dot nav-live-dot" aria-hidden />}{children}</div>;
}

function Pair({ a, b, middle }: { a: Side; b: Side; middle: React.ReactNode }) {
  const team = (s: Side, right?: boolean) => (
    <span className={right ? 'wm2-team wm2-team-b' : 'wm2-team'}>
      <TeamCrest team={s.team} size={44} />
      <FitText text={s.name} max={20} min={10} lines={1} className="min-w-0 flex-1 font-logik-extended-bold uppercase leading-tight" style={{ color: 'var(--ink-title)' }} />
    </span>
  );
  return <div className="wm2-pair">{team(a)}<span className="wm2-mid">{middle}</span>{team(b, true)}</div>;
}

function Links({ m, extra }: { m: Moment; extra?: React.ReactNode }) {
  const action = useAction(m);
  const t = useTranslations('v9');
  const primary = action && (m.kind === 'live' && action.href || m.kind === 'registration' && !m.mine);
  return (
    <div className="wm2-links">
      {action && (primary
        ? <ActionLink action={action} className="inline-flex items-center gap-2 px-5 h-11 font-logik-extended-bold text-[12px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: 'var(--accent)', clipPath: CHAMFER }} />
        : <ActionLink action={action} className="v9-link inline-flex items-center gap-2 min-h-[40px]" />)}
      {m.kind === 'live' && action?.href && <PlaceLink to={m.match.place} className="v9-link inline-flex items-center min-h-[40px]">{t('start.details')}</PlaceLink>}
      {m.kind === 'next' && m.prep && <PlaceLink to={m.match.place} className="v9-link inline-flex items-center min-h-[40px]">{t('start.details')}</PlaceLink>}
      {extra}
    </div>
  );
}

function LiveBody({ m }: { m: Extract<Moment, { kind: 'live' }> }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const game = useGameLine(m.game);
  const k = killsOf(m);
  return (
    <>
      <Kicker live>{t('start.live')}<span className="wm2-quiet">{m.context}</span></Kicker>
      <Pair a={m.a} b={m.b} middle={<span className="wm2-big">{m.scoreA}<span className="wm2-colon">:</span>{m.scoreB}</span>} />
      <p className="wm2-line">{[game, k ? `${W.kills} ${k.a}:${k.b}` : null].filter(Boolean).join(' · ') || m.context}</p>
      <Links m={m} extra={m.others.map((x) => (
        <PlaceLink key={x.id} to={x.place} className="v9-link inline-flex items-center gap-1.5 min-h-[40px] text-[13px]" style={{ color: 'var(--ink-muted)' }}>
          <TeamCrest team={season.team(x.a)} size={16} />{x.scoreA ?? 0}:{x.scoreB ?? 0}<TeamCrest team={season.team(x.b)} size={16} />
        </PlaceLink>
      ))} />
    </>
  );
}

function Body({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  switch (m.kind) {
    case 'live': return <LiveBody m={m} />;
    case 'next':
      return (
        <>
          <Kicker>{t('start.next')}<span className="wm2-quiet">{m.context}</span></Kicker>
          <Pair a={m.a} b={m.b} middle={<span className="wm2-big">{m.at?.time ?? '—'}</span>} />
          {m.at && <p className="wm2-line"><span className="capitalize">{m.at.weekdayLong}</span>, {m.at.dateLong} · {m.until}</p>}
          <Links m={m} />
        </>
      );
    case 'champion':
      return (
        <>
          <Kicker>{t('start.champion')}</Kicker>
          <PlaceLink to={m.team.place} className="wm2-champ group">
            <span className="relative shrink-0"><span aria-hidden className="wm2-glow" /><TeamCrest team={m.team} size={72} className="relative" /></span>
            <FitText text={m.team.name} max={34} min={18} lines={2} className="font-logik-extended-bold uppercase leading-tight group-hover:underline underline-offset-4" style={{ color: 'var(--mark)' }} />
          </PlaceLink>
          {m.final && m.opponent && (
            <p className="wm2-line">{t('start.final', { score: m.score ?? '' })} · <span className="wm2-loser"><TeamCrest team={m.opponent} size={18} />{m.opponent.name}</span></p>
          )}
        </>
      );
    case 'registration':
    case 'draw': {
      const reg = m.kind === 'registration';
      const at = reg ? m.closesAt : m.drawAt;
      return (
        <>
          <Kicker>{reg ? t('start.registration') : t('start.draw')}</Kicker>
          <Countdown to={reg ? m.closes : m.at} className="wm2-big block mt-3" />
          <p className="wm2-line">{reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time })}{m.teams.length > 0 && <> · {t('start.in', { n: m.teams.length })}</>}</p>
          <Links m={m} extra={m.teams.length > 0 && <PlaceLink to={{ kind: 'teams' }} className="flex -space-x-1.5 min-h-[40px] items-center">{m.teams.slice(-8).reverse().map((x) => <TeamCrest key={x.id} team={x} size={22} className="rounded-full" />)}</PlaceLink>} />
        </>
      );
    }
  }
}

function Typed() {
  const m = useMoment();
  if (!m) return null;
  return <section className="wm2" aria-live="polite"><Body m={m} /></section>;
}

function Hero({ media, title, description, links }: HeroParts) {
  return (
    <>
      {media}
      <div className="v9-hero-text wm2-grid">
        <div className="min-w-0">{title}{description}{links}</div>
        <Typed />
      </div>
    </>
  );
}

export default defineMoment({ name: 'Typografia', Hero });
