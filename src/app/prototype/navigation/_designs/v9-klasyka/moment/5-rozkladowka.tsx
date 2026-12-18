'use client';

// 5 Rozkładówka: an editorial split. The two sides of the moment stand large on either side of the
// title and the description, as a magazine spread puts two faces either side of its headline; the
// line above the title says what it is and when. No box: crests, names and numbers on the page.

import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { FitText, TeamCrest } from '../../../_shared/pieces/basics';
import { Countdown } from '../../../_shared/pieces/matches';
import type { Team } from '../../../_shared/season/world';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';

function Face({ side, score, label, lit, dim, right }: { side: Side | { team: Team; name: string }; score?: React.ReactNode; label?: string; lit?: boolean; dim?: boolean; right?: boolean }) {
  const body = (
    <>
      {label && <span className="wm5-label">{label}</span>}
      <span className="wm5-crest-row">
        <span className="relative">
          {lit && <span aria-hidden className="wm5-glow" />}
          <TeamCrest team={side.team} size={132} className="relative drop-shadow-[0_14px_28px_rgba(0,0,0,.4)]" />
        </span>
        {score !== undefined && <span className="wm5-score" style={{ color: lit ? 'var(--mark)' : undefined }}>{score}</span>}
      </span>
      <FitText text={side.name} max={20} min={12} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: lit ? 'var(--mark)' : 'var(--ink-title)' }} />
    </>
  );
  const cls = cn('wm5-face', right && 'wm5-face-b');
  const style = dim ? { opacity: 0.5, filter: 'grayscale(1)' } : undefined;
  return side.team ? <PlaceLink to={side.team.place} className={cls} style={style}>{body}</PlaceLink> : <span className={cls} style={style}>{body}</span>;
}

function Act({ m }: { m: Moment }) {
  const action = useAction(m);
  if (!action) return null;
  const strong = (m.kind === 'live' && !!m.watch) || (m.kind === 'registration' && !m.mine);
  return strong
    ? <ActionLink action={action} className="inline-flex items-center gap-2 px-4 h-9 font-logik-extended-bold text-[11.5px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: 'var(--accent)', clipPath: CHAMFER }} />
    : <ActionLink action={action} className="v9-link text-[13.5px] font-semibold" />;
}

function Line({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  const game = useGameLine(m.kind === 'live' ? m.game : null);
  const k = m.kind === 'live' ? killsOf(m) : null;
  let parts: React.ReactNode;
  switch (m.kind) {
    case 'live':
      parts = <><span className="wm5-kicker"><span className="wm5-dot nav-live-dot" aria-hidden />{t('start.live')}</span><span className="wm5-big">{m.scoreA}<span className="opacity-40 mx-1">:</span>{m.scoreB}</span><span>{[game, k && `${W.kills} ${k.a}:${k.b}`, m.context].filter(Boolean).join(' · ')}</span></>;
      break;
    case 'next':
      parts = <><span className="wm5-kicker">{t('start.next')}</span>{m.at && <span className="wm5-big">{m.at.time}</span>}<span>{m.at ? <><span className="capitalize">{m.at.weekdayLong}</span>, {m.at.dateLong}, {m.until} · {m.context}</> : m.context}</span></>;
      break;
    case 'champion':
      parts = <><span className="wm5-kicker">{t('start.champion')}</span>{m.score && <span>{t('start.final', { score: m.score })}</span>}</>;
      break;
    default: {
      const reg = m.kind === 'registration';
      const at = reg ? m.closesAt : m.drawAt;
      parts = <><span className="wm5-kicker">{reg ? t('start.registration') : t('start.draw')}</span><span>{reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time })}</span></>;
    }
  }
  return <div className="wm5-line">{parts}<span className="wm5-act"><Act m={m} /></span></div>;
}

function Others({ m }: { m: Extract<Moment, { kind: 'live' }> }) {
  const season = useSeason();
  if (!m.others.length) return null;
  return (
    <div className="wm5-others">
      {m.others.map((x) => (
        <PlaceLink key={x.id} to={x.place} className="v9-link inline-flex items-center gap-1.5">
          {W.also}: <TeamCrest team={season.team(x.a)} size={16} />{season.team(x.a)?.name} <b className="tabular-nums">{x.scoreA ?? 0}:{x.scoreB ?? 0}</b> {season.team(x.b)?.name}<TeamCrest team={season.team(x.b)} size={16} />
        </PlaceLink>
      ))}
    </div>
  );
}

function useSides(m: Moment): [React.ReactNode, React.ReactNode] {
  const t = useTranslations('v9');
  switch (m.kind) {
    case 'live': return [<Face key="a" side={m.a} score={m.scoreA} lit={m.scoreA > m.scoreB} />, <Face key="b" side={m.b} score={m.scoreB} lit={m.scoreB > m.scoreA} right />];
    case 'next': return [<Face key="a" side={m.a} />, <Face key="b" side={m.b} right />];
    case 'champion': return [
      <Face key="a" side={{ team: m.team, name: m.team.name }} label={W.champion} lit />,
      m.opponent ? <Face key="b" side={{ team: m.opponent, name: m.opponent.name }} label={W.runnerUp} dim right /> : <span key="b" />,
    ];
    default: {
      const reg = m.kind === 'registration';
      return [
        <span key="a" className="wm5-face"><span className="wm5-label">{reg ? W.until : W.untilDraw}</span><Countdown to={reg ? m.closes : m.at} className="wm5-count" /></span>,
        <PlaceLink key="b" to={{ kind: 'teams' }} className="wm5-face wm5-face-b group">
          <span className="wm5-wall">{m.teams.slice(-9).reverse().map((x) => <TeamCrest key={x.id} team={x} size={40} />)}</span>
          <span className="text-[13px] group-hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('start.in', { n: m.teams.length })}</span>
        </PlaceLink>,
      ];
    }
  }
}

function Spread({ title, description, links, m }: Omit<HeroParts, 'media'> & { m: Moment }) {
  const [a, b] = useSides(m);
  return (
    <div className="wm5" aria-live="polite">
      <div className="wm5-side">{a}</div>
      <div className="wm5-text">
        <Line m={m} />
        {title}{description}{links}
        {m.kind === 'live' && <Others m={m} />}
      </div>
      <div className="wm5-side">{b}</div>
    </div>
  );
}

function Hero({ media, title, description, links }: HeroParts) {
  const m = useMoment();
  return (
    <>
      {media}
      {m ? <Spread m={m} title={title} description={description} links={links} /> : <div className="min-w-0">{title}{description}{links}</div>}
    </>
  );
}

export default defineMoment({ name: 'Rozkładówka', Hero });
