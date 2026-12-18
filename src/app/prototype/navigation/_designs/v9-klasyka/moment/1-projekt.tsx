'use client';

// 1 Projekt: the owner's designer's mock, on the page's tokens. A panel lifted a little off the
// surface with accent slashes; a kicker and the stage on thin lines; two team cards turned in 3D
// toward the middle, each with an accent edge and a dark plate for the name; the score (or the time)
// big and italic between them; a hexagonal button on a line; a slim bar for the game's kills.

import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { Countdown } from '../../../_shared/pieces/matches';
import { TeamCrest } from '../../../_shared/pieces/basics';
import type { Team } from '../../../_shared/season/world';
import { defineMoment, type HeroParts } from './kit';
import { useMoment, type Moment } from './model';
import { ActionLink, goldText, killsOf, useAction, useGameLine, W } from './parts';

function Card({ team, name, side, dim }: { team: Team | null; name: string; side: 'a' | 'b'; dim?: boolean }) {
  const body = (
    <>
      <span className="wm1-face">
        <span className="wm1-face-bg" aria-hidden><TeamCrest team={team} size={220} /></span>
        <TeamCrest team={team} size={104} className="relative drop-shadow-[0_10px_20px_rgba(0,0,0,.45)]" />
      </span>
      <span className="wm1-edge" aria-hidden />
      <span className="wm1-plate">{name}</span>
    </>
  );
  const cls = cn('wm1-card', side === 'a' ? 'wm1-card-a' : 'wm1-card-b');
  return team ? <PlaceLink to={team.place} className={cls} data-dim={dim || undefined}>{body}</PlaceLink> : <span className={cls}>{body}</span>;
}

function Top({ left, right, live }: { left: React.ReactNode; right?: React.ReactNode; live?: boolean }) {
  return (
    <div className="wm1-top">
      <span className="wm1-kicker">{live && <span className="wm1-dot nav-live-dot" aria-hidden />}{left}</span>
      <span className="wm1-rule" aria-hidden />
      {right && <><span className="wm1-rule wm1-rule-short" aria-hidden /><span className="wm1-stage-name">{right}</span><span className="wm1-slash" aria-hidden /></>}
    </div>
  );
}

function Button({ m }: { m: Moment }) {
  const action = useAction(m);
  if (!action) return null;
  return (
    <div className="wm1-cta">
      <span className="wm1-cta-line" aria-hidden />
      <ActionLink action={action} className="wm1-btn" />
      <span className="wm1-cta-line" aria-hidden />
    </div>
  );
}

function Crests({ teams }: { teams: readonly Team[] }) {
  const t = useTranslations('v9');
  return (
    <PlaceLink to={{ kind: 'teams' }} className="wm1-bar">
      <span className="flex -space-x-1.5">{teams.slice(-9).reverse().map((x) => <TeamCrest key={x.id} team={x} size={22} className="rounded-full" />)}</span>
      <span>{t('start.in', { n: teams.length })}</span>
    </PlaceLink>
  );
}

function Live({ m }: { m: Extract<Moment, { kind: 'live' }> }) {
  const t = useTranslations('v9');
  const game = useGameLine(m.game);
  const k = killsOf(m);
  return (
    <>
      <Top live left={t('start.live')} right={m.context} />
      <div className="wm1-stage">
        <Card team={m.a.team} name={m.a.name} side="a" />
        <PlaceLink to={m.match.place} className="wm1-mid">
          <span className="wm1-score">{m.scoreA}<span className="wm1-colon">:</span>{m.scoreB}</span>
          {game && <span className="wm1-sub">{game}</span>}
        </PlaceLink>
        <Card team={m.b.team} name={m.b.name} side="b" />
      </div>
      <Button m={m} />
      {k && (
        <PlaceLink to={m.match.place} className="wm1-bar">
          <TeamCrest team={m.a.team} size={22} className="rounded-full" />
          <span className="truncate">{m.a.team?.tag || m.a.name}</span>
          <span className="wm1-bar-score">{k.a}<span className="opacity-50 mx-1">:</span>{k.b}</span>
          <span className="truncate">{m.b.team?.tag || m.b.name}</span>
          <TeamCrest team={m.b.team} size={22} className="rounded-full" />
          <span className="wm1-bar-note">{W.kills}{k.lead !== 0 && ` · ${goldText(k.lead)} ${W.gold} ${(k.lead > 0 ? m.a.team?.tag || m.a.name : m.b.team?.tag || m.b.name)}`}</span>
        </PlaceLink>
      )}
      {m.others.map((x) => <OtherBar key={x.id} match={x} />)}
    </>
  );
}

function OtherBar({ match: x }: { match: Extract<Moment, { kind: 'live' }>['others'][number] }) {
  const season = useSeason();
  const a = season.team(x.a);
  const b = season.team(x.b);
  return (
    <PlaceLink to={x.place} className="wm1-bar wm1-bar-quiet">
      <span className="wm1-bar-note !ml-0 !mr-2">{W.also}</span>
      <TeamCrest team={a} size={18} /><span className="truncate">{a?.name}</span>
      <span className="wm1-bar-score">{x.scoreA ?? 0}:{x.scoreB ?? 0}</span>
      <span className="truncate">{b?.name}</span><TeamCrest team={b} size={18} />
    </PlaceLink>
  );
}

function Next({ m }: { m: Extract<Moment, { kind: 'next' }> }) {
  const t = useTranslations('v9');
  return (
    <>
      <Top left={t('start.next')} right={m.context} />
      <div className="wm1-stage">
        <Card team={m.a.team} name={m.a.name} side="a" />
        <PlaceLink to={m.match.place} className="wm1-mid">
          {m.at ? (
            <>
              <span className="wm1-sub uppercase tracking-[0.14em]">{m.at.weekdayLong}</span>
              <span className="wm1-score wm1-time">{m.at.time}</span>
              <span className="wm1-sub">{m.at.dateLong} · {m.until}</span>
            </>
          ) : <span className="wm1-sub">{t('start.next')}</span>}
        </PlaceLink>
        <Card team={m.b.team} name={m.b.name} side="b" />
      </div>
      <Button m={m} />
    </>
  );
}

function Champion({ m }: { m: Extract<Moment, { kind: 'champion' }> }) {
  const t = useTranslations('v9');
  return (
    <>
      <Top left={t('start.champion')} right={m.final ? t('stage.final') : undefined} />
      <div className="wm1-stage">
        <Card team={m.team} name={m.team.name} side="a" />
        <PlaceLink to={m.team.place} className="wm1-mid">
          <span className="wm1-score wm1-time">{W.champion}</span>
          {m.score && <span className="wm1-sub">{t('start.final', { score: m.score })}</span>}
        </PlaceLink>
        {m.opponent ? <Card team={m.opponent} name={m.opponent.name} side="b" dim /> : <span className="wm1-card wm1-card-b opacity-0" aria-hidden />}
      </div>
      <Button m={m} />
    </>
  );
}

function Countdowns({ m }: { m: Extract<Moment, { kind: 'registration' | 'draw' }> }) {
  const t = useTranslations('v9');
  const reg = m.kind === 'registration';
  const at = reg ? m.closesAt : m.drawAt;
  return (
    <>
      <Top left={reg ? t('start.registration') : t('start.draw')} right={reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time })} />
      <div className="wm1-stage wm1-stage-solo">
        <span className="wm1-mid">
          <span className="wm1-sub uppercase tracking-[0.14em]">{reg ? W.until : W.untilDraw}</span>
          <Countdown to={reg ? m.closes : m.at} className="wm1-score wm1-time" />
        </span>
      </div>
      <Button m={m} />
      {m.teams.length > 0 && <Crests teams={m.teams} />}
    </>
  );
}

function Panel() {
  const m = useMoment();
  if (!m) return null;
  return (
    <section className="wm1" aria-live="polite">
      <span className="wm1-slashes" aria-hidden />
      {m.kind === 'live' ? <Live m={m} /> : m.kind === 'next' ? <Next m={m} /> : m.kind === 'champion' ? <Champion m={m} /> : <Countdowns m={m} />}
    </section>
  );
}

function Hero({ media, title, description, links }: HeroParts) {
  return (
    <>
      {media}
      <div className="v9-hero-text wm1-grid">
        <div className="min-w-0">{title}{description}{links}</div>
        <Panel />
      </div>
    </>
  );
}

export default defineMoment({ name: 'Projekt', Hero });
