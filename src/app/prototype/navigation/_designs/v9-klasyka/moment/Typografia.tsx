'use client';

// Start's moment, "Typografia" (WP-77, the owner's choice in WP-79): no card. The moment is set as
// type on the hero, a second column that answers the title: the same kicker as the blocks below, a
// line in the title's face and size, a sentence in the description's colour behind the same accent
// rule, and links in the links row's style. It draws `useMoment()` (model.ts).

import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useSeason } from '../../../_shared/context';
import { PlaceLink } from '../../../_shared/nav';
import { TeamCrest } from '../../../_shared/pieces/basics';
import type { SeasonMatch } from '../../../_shared/season/season';
import { Countdown } from '../../../_shared/pieces/matches';
import { useSharedFit } from './fit';
import { useMoment, type Moment, type Side } from './model';
import { ActionLink, killsOf, useAction, useGameLine, W } from './parts';
import './moment.css';

function Kicker({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return <div className="wm2-kicker">{live && <span className="wm2-dot nav-live-dot" aria-hidden />}{children}</div>;
}

/** Two crests facing each other with the score or the time between them, and the two names under them at
 * one shared size that fits both (useSharedFit): never a break inside a word. */
function Pair({ a, b, middle, label }: { a: Side; b: Side; middle: React.ReactNode; label: string }) {
  const name = useSharedFit([a.name, b.name], { max: 22, min: 11, lines: 2 });
  return (
    <div className="wm2-pair" role="group" aria-label={label}>
      <div className="wm2-faces" aria-hidden>
        <TeamCrest team={a.team} size={52} className="wm2-crest" />
        <span className="wm2-mid">{middle}</span>
        <TeamCrest team={b.team} size={52} className="wm2-crest justify-self-end" />
      </div>
      <div className="wm2-names" aria-hidden>
        {[a, b].map((s, i) => (
          <span key={i} className={i ? 'wm2-name wm2-name-b' : 'wm2-name'}>
            {s.team ? <PlaceLink to={s.team.place} tabIndex={-1} className="hover:underline underline-offset-4"><span ref={name(i)} className="block font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }}>{s.name}</span></PlaceLink>
              : <span ref={name(i)} className="block font-logik-extended-bold uppercase" style={{ color: 'var(--ink-muted)' }}>{s.name}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The other matches on at the same time: each in one line with both names, the score and a link. */
export function AlsoLive({ list }: { list: readonly SeasonMatch[] }) {
  const t = useTranslations('v9');
  const season = useSeason();
  if (!list.length) return null;
  return (
    <div className="wm2-also">
      <div className="wm2-also-head">{t('start.alsoLive')}</div>
      <ul>
        {list.map((x) => {
          const a = season.team(x.a);
          const b = season.team(x.b);
          return (
            <li key={x.id}>
              <PlaceLink to={x.place} className="wm2-also-row group">
                <span className="wm2-also-side"><span className="wm2-also-name">{a?.name}</span><TeamCrest team={a} size={22} /></span>
                <span className="wm2-also-score font-logik-extended-bold"><span aria-hidden className="wm2-dot nav-live-dot" />{x.scoreA ?? 0}:{x.scoreB ?? 0}</span>
                <span className="wm2-also-side wm2-also-b"><TeamCrest team={b} size={22} /><span className="wm2-also-name">{b?.name}</span></span>
              </PlaceLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MomentLinks({ m, extra }: { m: Moment; extra?: React.ReactNode }) {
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
  const game = useGameLine(m.game);
  const k = killsOf(m);
  return (
    <>
      <Kicker live>{t('start.live')}<span className="wm2-quiet">{m.context}</span></Kicker>
      <Pair a={m.a} b={m.b} label={`${m.a.name} ${m.scoreA}:${m.scoreB} ${m.b.name}`} middle={<span className="wm2-big">{m.scoreA}<span className="wm2-colon">:</span>{m.scoreB}</span>} />
      <p className="wm2-line">{[game, k ? `${W.kills} ${k.a}:${k.b}` : null].filter(Boolean).join(' · ') || m.context}</p>
      <MomentLinks m={m} />
      <AlsoLive list={m.others} />
    </>
  );
}

function ChampionName({ name }: { name: string }) {
  const ref = useSharedFit([name], { max: 34, min: 16, lines: 2 });
  return <span ref={ref(0)} className="block min-w-0 flex-1 font-logik-extended-bold uppercase group-hover:underline underline-offset-4" style={{ color: 'var(--mark)' }}>{name}</span>;
}

function Body({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  switch (m.kind) {
    case 'live': return <LiveBody m={m} />;
    case 'next':
      return (
        <>
          <Kicker>{t('start.next')}{m.at && <span className="wm2-quiet">{m.context}</span>}</Kicker>
          <Pair a={m.a} b={m.b} label={`${m.a.name} – ${m.b.name}, ${m.at?.time ?? ''}`} middle={m.at ? <span className="wm2-big">{m.at.time}</span> : <span className="wm2-big wm2-round">{m.context}</span>} />
          <p className="wm2-line">{m.at ? <><span className="capitalize">{m.at.weekdayLong}</span>, {m.at.dateLong} · {m.until}</> : t('hero.noTime')}</p>
          <MomentLinks m={m} />
        </>
      );
    case 'champion':
      return (
        <>
          <Kicker>{t('start.champion')}</Kicker>
          <PlaceLink to={m.team.place} className="wm2-champ group">
            <span className="relative shrink-0"><span aria-hidden className="wm2-glow" /><TeamCrest team={m.team} size={72} className="relative" /></span>
            <ChampionName name={m.team.name} />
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
          <MomentLinks m={m} extra={m.teams.length > 0 && <PlaceLink to={{ kind: 'teams' }} className="flex -space-x-1.5 min-h-[40px] items-center">{m.teams.slice(-8).reverse().map((x) => <TeamCrest key={x.id} team={x} size={22} className="rounded-full" />)}</PlaceLink>} />
        </>
      );
    }
  }
}

/** The moment as type, the second column of Start's first screen (its grid: `.wm2-grid`). */
export function MomentText() {
  const m = useMoment();
  if (!m) return null;
  return <section className="wm2" aria-live="polite"><Body m={m} /></section>;
}
