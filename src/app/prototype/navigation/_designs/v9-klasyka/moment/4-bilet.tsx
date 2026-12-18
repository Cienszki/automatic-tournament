'use client';

// 4 Bilet: a ticket. A stub in the accent colour carries the date as a poster would (the weekday,
// the day of the month large, the month), torn off along a perforation from the body, which has the
// teams, the hour and the countdown. The ticket's corners are cut as the site's buttons are, and it
// casts no shadow: it lies on the page.

import { Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { FitText, TeamCrest } from '../../../_shared/pieces/basics';
import { Countdown } from '../../../_shared/pieces/matches';
import type { Words } from '../../../_shared/season/time';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';

const month = (w: Words) => w.dateLong.replace(/^\d+\s*/, '');

function Stub({ children }: { children: React.ReactNode }) {
  return <div className="wm4-stub">{children}</div>;
}
function DateStub({ w, label }: { w: Words; label?: string }) {
  return (
    <Stub>
      {label && <span className="wm4-stub-small">{label}</span>}
      <span className="wm4-stub-small">{w.weekday}</span>
      <span className="wm4-day">{w.day}</span>
      <span className="wm4-stub-small">{month(w)}</span>
    </Stub>
  );
}

function Row({ side, score, lit, dim }: { side: Side; score?: React.ReactNode; lit?: boolean; dim?: boolean }) {
  return (
    <span className="wm4-row" style={{ opacity: dim ? 0.5 : 1, filter: dim ? 'grayscale(1)' : undefined }}>
      <TeamCrest team={side.team} size={30} />
      <FitText text={side.name} max={16} min={11} lines={1} className="min-w-0 flex-1 font-logik-extended-bold uppercase" style={{ color: lit ? 'var(--mark)' : 'var(--ink-title)' }} />
      {score !== undefined && <span className="wm4-row-score" style={{ color: lit ? 'var(--mark)' : undefined }}>{score}</span>}
    </span>
  );
}

function Actions({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  const action = useAction(m);
  const details = (m.kind === 'live' && !!m.watch) || (m.kind === 'next' && !!m.prep);
  if (!action) return null;
  return (
    <div className="wm4-actions">
      <ActionLink action={action} className="wm4-btn" />
      {details && (m.kind === 'live' || m.kind === 'next') && <PlaceLink to={m.match.place} className="v9-link text-[13px] font-semibold">{t('start.details')}</PlaceLink>}
    </div>
  );
}

function LiveTicket({ m }: { m: Extract<Moment, { kind: 'live' }> }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const game = useGameLine(m.game);
  const k = killsOf(m);
  const leadA = m.scoreA > m.scoreB;
  const leadB = m.scoreB > m.scoreA;
  return (
    <>
      <Stub>
        <span className="wm4-stub-small inline-flex items-center gap-1.5"><span className="wm4-dot nav-live-dot" aria-hidden />{t('start.live')}</span>
        <span className="wm4-day">{m.game ? m.game.number : '–'}</span>
        <span className="wm4-stub-small">{m.game ? t('start.game', { n: '' }).trim() : ''}</span>
      </Stub>
      <div className="wm4-body">
        <div className="wm4-kicker">{m.context}{game && <span className="wm4-kicker-right">{game}</span>}</div>
        <PlaceLink to={m.match.place} className="wm4-rows">
          <Row side={m.a} score={m.scoreA} lit={leadA} />
          <Row side={m.b} score={m.scoreB} lit={leadB} />
        </PlaceLink>
        {(k || m.others.length > 0) && (
          <p className="wm4-note">
            {k && `${W.kills} ${k.a}:${k.b}`}
            {m.others.map((x) => <span key={x.id} className="block">{W.also}: {season.team(x.a)?.name} {x.scoreA ?? 0}:{x.scoreB ?? 0} {season.team(x.b)?.name}</span>)}
          </p>
        )}
        <Actions m={m} />
      </div>
    </>
  );
}

function NextTicket({ m }: { m: Extract<Moment, { kind: 'next' }> }) {
  const t = useTranslations('v9');
  return (
    <>
      {m.at ? <DateStub w={m.at} /> : <Stub><span className="wm4-day">?</span></Stub>}
      <div className="wm4-body">
        <div className="wm4-kicker">{t('start.next')}<span className="wm4-kicker-right">{m.context}</span></div>
        <div className="wm4-split">
          <PlaceLink to={m.match.place} className="wm4-rows"><Row side={m.a} /><Row side={m.b} /></PlaceLink>
          {m.at && <span className="wm4-hour">{m.at.time}<span className="wm4-until">{m.until}</span></span>}
        </div>
        <Actions m={m} />
      </div>
    </>
  );
}

function ChampionTicket({ m }: { m: Extract<Moment, { kind: 'champion' }> }) {
  const t = useTranslations('v9');
  const [own, theirs] = (m.score ?? ':').split(':');
  return (
    <>
      <Stub>
        <Trophy className="w-7 h-7" aria-hidden />
        <span className="wm4-stub-small mt-2">{W.champion}</span>
      </Stub>
      <div className="wm4-body">
        <div className="wm4-kicker">{t('start.champion')}{m.final && <span className="wm4-kicker-right">{t('stage.final')}</span>}</div>
        <PlaceLink to={m.team.place} className="wm4-rows">
          <Row side={{ team: m.team, name: m.team.name }} score={m.final ? own : undefined} lit />
          {m.opponent && <Row side={{ team: m.opponent, name: m.opponent.name }} score={theirs} dim />}
        </PlaceLink>
      </div>
    </>
  );
}

function CountTicket({ m }: { m: Extract<Moment, { kind: 'registration' | 'draw' }> }) {
  const t = useTranslations('v9');
  const reg = m.kind === 'registration';
  const at = reg ? m.closesAt : m.drawAt;
  return (
    <>
      <DateStub w={at} label={reg ? W.closes : t('start.draw')} />
      <div className="wm4-body">
        <div className="wm4-kicker">{reg ? t('start.registration') : t('start.draw')}<span className="wm4-kicker-right">{at.time}</span></div>
        <Countdown to={reg ? m.closes : m.at} className="wm4-hour block mt-2" />
        {m.teams.length > 0 && (
          <PlaceLink to={{ kind: 'teams' }} className="group flex items-center gap-3 mt-3">
            <span className="flex -space-x-1.5">{m.teams.slice(-9).reverse().map((x) => <TeamCrest key={x.id} team={x} size={22} className="rounded-full" />)}</span>
            <span className="text-[12.5px] group-hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('start.in', { n: m.teams.length })}</span>
          </PlaceLink>
        )}
        <Actions m={m} />
      </div>
    </>
  );
}

function Ticket() {
  const m = useMoment();
  if (!m) return null;
  return (
    <section className="wm4" aria-live="polite">
      {m.kind === 'live' ? <LiveTicket m={m} /> : m.kind === 'next' ? <NextTicket m={m} /> : m.kind === 'champion' ? <ChampionTicket m={m} /> : <CountTicket m={m} />}
    </section>
  );
}

function Hero({ media, title, description, links }: HeroParts) {
  return (
    <>
      {media}
      <div className="v9-hero-text wm4-grid">
        <div className="min-w-0">{title}{description}{links}</div>
        <Ticket />
      </div>
    </>
  );
}

export default defineMoment({ name: 'Bilet', Hero });
