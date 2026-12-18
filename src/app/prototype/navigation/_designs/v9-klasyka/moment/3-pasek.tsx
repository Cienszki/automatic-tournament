'use client';

// 3 Pasek: a broadcast "lower third". The title, description and links take the hero's whole width,
// and the moment is one band across the bottom of the first screen, on the same lines and wash as
// Etap turnieju under it: an accent tab with the state, the teams either side of the score or the
// time, and the one action at the right edge.

import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { FitText, TeamCrest } from '../../../_shared/pieces/basics';
import { Countdown } from '../../../_shared/pieces/matches';
import type { Team } from '../../../_shared/season/world';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';

function Name({ side, right, dim, lit }: { side: Side | { team: Team; name: string }; right?: boolean; dim?: boolean; lit?: boolean }) {
  return (
    <span className={right ? 'wm3-name wm3-name-b' : 'wm3-name'} style={{ opacity: dim ? 0.5 : 1, filter: dim ? 'grayscale(1)' : undefined }}>
      <TeamCrest team={side.team} size={40} />
      <FitText text={side.name} max={18} min={11} lines={1} className="min-w-0 flex-1 font-logik-extended-bold uppercase" style={{ color: lit ? 'var(--mark)' : 'var(--ink-title)' }} />
    </span>
  );
}

function Band({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const action = useAction(m);
  const game = useGameLine(m.kind === 'live' ? m.game : null);
  let tab: React.ReactNode;
  let left: React.ReactNode = null;
  let centre: React.ReactNode;
  let note: React.ReactNode = null;
  let to = action?.to;
  switch (m.kind) {
    case 'live': {
      const k = killsOf(m);
      tab = <><span className="wm3-dot nav-live-dot" aria-hidden />{t('start.live')}</>;
      left = m.context;
      centre = <><Name side={m.a} /><span className="wm3-score">{m.scoreA}<span className="opacity-40 mx-1.5">:</span>{m.scoreB}</span><Name side={m.b} right /></>;
      note = <>{game}{k && <span className="block">{W.kills} {k.a}:{k.b}</span>}{m.others.map((x) => <span key={x.id} className="block">{W.also}: {season.team(x.a)?.tag || season.team(x.a)?.name} {x.scoreA ?? 0}:{x.scoreB ?? 0} {season.team(x.b)?.tag || season.team(x.b)?.name}</span>)}</>;
      to = m.match.place;
      break;
    }
    case 'next':
      tab = t('start.next');
      left = m.context;
      centre = <><Name side={m.a} /><span className="wm3-time"><span className="wm3-small capitalize">{m.at?.weekdayLong}</span>{m.at?.time ?? '—'}</span><Name side={m.b} right /></>;
      note = m.at && <>{m.at.dateLong}<span className="block">{m.until}</span></>;
      to = m.match.place;
      break;
    case 'champion':
      tab = t('start.champion');
      centre = <><Name side={{ team: m.team, name: m.team.name }} lit /><span className="wm3-score">{m.score ?? ''}</span>{m.opponent ? <Name side={{ team: m.opponent, name: m.opponent.name }} right dim /> : <span />}</>;
      note = m.final && t('stage.final');
      to = m.team.place;
      break;
    default: {
      const reg = m.kind === 'registration';
      const at = reg ? m.closesAt : m.drawAt;
      tab = reg ? t('start.registration') : t('start.draw');
      left = reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time });
      centre = (
        <>
          <PlaceLink to={{ kind: 'teams' }} className="wm3-crests"><span className="flex -space-x-1.5">{m.teams.slice(-10).reverse().map((x) => <TeamCrest key={x.id} team={x} size={28} className="rounded-full" />)}</span></PlaceLink>
          <Countdown to={reg ? m.closes : m.at} className="wm3-score" />
          <span className="wm3-name wm3-name-b text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('start.in', { n: m.teams.length })}</span>
        </>
      );
    }
  }
  return (
    <section className="wm3" aria-live="polite">
      <span className="wm3-tab" style={{ clipPath: CHAMFER }}>{tab}</span>
      {left && <span className="wm3-left">{left}</span>}
      {to ? <PlaceLink to={to} className="wm3-centre">{centre}</PlaceLink> : <span className="wm3-centre">{centre}</span>}
      {note && <span className="wm3-note">{note}</span>}
      {action && <ActionLink action={action} className="wm3-action" style={{ clipPath: CHAMFER }} />}
    </section>
  );
}

function Lower() {
  const m = useMoment();
  return m ? <Band m={m} /> : null;
}

function Hero({ media, title, description, links }: HeroParts) {
  return (
    <>
      {media}
      <div className="min-w-0">{title}{description}{links}</div>
      <Lower />
    </>
  );
}

export default defineMoment({ name: 'Pasek', Hero });
