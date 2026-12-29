'use client';

// A match, drawn to fill its window without scrolling on a computer (match.css): the fixture as a
// line of the schedule's poster, what a visitor can do, then its games side by side (MatchGames.tsx),
// or, before the first one, the line-ups and what the teams played before (MatchBefore.tsx).

import { CalendarPlus, ChevronDown, ClipboardList, Gavel, CalendarClock, Mic, RotateCcw } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useNow, useSeason } from '../context';
import { penaltiesOf, proposalOf, standinsOf } from '../fixtures/schedule';
import { PlaceLink } from '../nav';
import { LiveDot, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { streamHref, useCastable, useCastersOf } from '../pieces/casters';
import { Countdown, Name, untilText, useLiveGame, useSideName } from '../pieces/matches';
import { TwitchIcon } from '../pieces/links';
import { matchContext } from '../season/rounds';
import type { SeasonMatch } from '../season/season';
import { DAY, HOUR, words } from '../season/time';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { History, MatchBefore } from './MatchBefore';
import { MatchGames, useBoards } from './MatchGames';
import type { ScreenProps } from './Screen';
import './match.css';

export { matchContext };

const GREY = 'color-mix(in srgb, var(--ink) 50%, transparent)';

function TeamSide({ m, side }: { m: SeasonMatch; side: 'a' | 'b' }) {
  const season = useSeason();
  const { team, text } = useSideName(m, side);
  const won = m.status === 'done' && !!m[side] && m.winnerId === m[side];
  const lost = m.status === 'done' && !!m.winnerId && !won;
  const rec = team ? season.recordOfTeam(team.id) : null;
  const body = (
    <>
      <span className="mx-side-text">
        <Name text={text} className="font-logik-extended-bold uppercase" share={team ? 0.5 : 0.36} style={{ color: won ? 'var(--mark)' : lost ? GREY : team ? 'var(--ink-title)' : 'var(--ink-muted)' }} />
        {rec && rec.w + rec.d + rec.l > 0 && <span className="mx-side-record">{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`}</span>}
      </span>
      <TeamCrest team={team} size={84} className={cn('mx-crest', lost && 'mx-crest-lost')} />
    </>
  );
  const cls = cn('mx-side', side === 'b' && 'mx-side-b');
  return team ? <PlaceLink to={team.place} className={cls}>{body}</PlaceLink> : <span className={cls}>{body}</span>;
}

/** The score, or the hour, or the day by which it must be played; under it, when it is and what is unusual about it. */
function Middle({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const now = useNow(60_000);
  const game = useLiveGame(m);
  const w = m.at === null ? null : words(m.at, season.zone);
  const digit = (s: 'a' | 'b') => (m.status !== 'done' || !m.winnerId ? 'var(--ink-title)' : m.winnerId === m[s] ? 'var(--mark)' : GREY);
  const extra = m.kind === 'showmatch' ? t('schedule.showmatch') : m.kind === 'tiebreak' ? t('schedule.extra') : null;
  const scored = m.scoreA !== null && m.scoreB !== null;
  return (
    <div className="mx-middle">
      {scored ? <div className="mx-score font-logik-extended-bold"><span style={{ color: digit('a') }}>{m.scoreA}</span><span className="mx-colon">:</span><span style={{ color: digit('b') }}>{m.scoreB}</span></div>
        : <div className={cn('mx-score font-logik-extended-bold', w ? 'mx-score-time' : 'mx-score-tbd')}>{w ? w.time : m.deadline ? t('schedule.until', { date: words(m.deadline, season.zone).date }) : t('schedule.toBeSet')}</div>}
      <div className="mx-when">
        {m.status === 'live' ? <span className="mx-onair"><LiveDot />{t('common.live')}{game && <> · {t('match.game', { n: game.number }).toLowerCase()}</>}</span>
          : w && <span>{scored ? `${w.weekday} ${w.date}, ${w.time}` : `${w.weekdayLong}, ${w.dateLong}`}</span>}
        {m.status === 'upcoming' && m.at !== null && <span className="mx-until">{m.at - now < DAY ? <>{t('common.inTime', { time: '' })}<Countdown to={m.at} /></> : untilText(m.at, now)}</span>}
        {m.forfeit && <span className="mx-odd">{t('common.walkover')}</span>}
        {extra && <span className="mx-odd">{extra}</span>}
      </div>
    </div>
  );
}

/** A ready event in the visitor's own Google Calendar, two hours long. */
function calendarUrl(m: SeasonMatch, title: string, where: string | null): string {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(m.at!)}/${stamp(m.at! + 2 * HOUR)}`, ...(where ? { location: where } : {}) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** One line: who casts it (each a link to their stream, the one whose stream it is first), and what a visitor can do now: watch, put it in a calendar, prepare the draft, cast. */
function Doors({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const { tournament } = useTournament();
  const casters = useCastersOf()(m);
  const cast = useCastable()(m);
  const lead = casters.find((c) => c.main)?.stream;
  const stream = lead ? streamHref(lead) : tournament?.twitchUrl ?? null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const title = t('match.calendarTitle', { tournament: tournament?.name ?? '', a: a?.name ?? t('common.tbd'), b: b?.name ?? t('common.tbd') });
  return (
    <div className="mx-doors">
      {casters.length > 0 && (
        <ul className="mx-casters" aria-label={t('schedule.cast', { names: '' }).replace(': ', '')}>
          <li aria-hidden className="mx-mic"><Mic /></li>
          {casters.map((c) => {
            const inner = <><PlayerAvatar player={{ name: c.name, avatar: c.avatar }} size={24} /><span className={cn(c.main && 'font-bold')}>{c.name}</span>{c.main && c.stream && <TwitchIcon width={13} height={13} />}</>;
            return <li key={c.id}>{c.stream ? <a href={streamHref(c.stream)} target="_blank" rel="noopener noreferrer" title={c.main ? t('match.leads') : undefined}>{inner}</a> : <span>{inner}</span>}</li>;
          })}
        </ul>
      )}
      {m.status === 'live' && stream && <a href={stream} target="_blank" rel="noopener noreferrer" className="mx-door"><TwitchIcon width={16} height={16} />{t('match.watch')}</a>}
      {m.status === 'upcoming' && m.at !== null && <a href={calendarUrl(m, title, stream)} target="_blank" rel="noopener noreferrer" className="mx-door"><CalendarPlus aria-hidden />{t('match.calendar')}</a>}
      {a && b && m.status !== 'done' && <PlaceLink to={{ kind: 'prep', pair: [a.slug, b.slug] }} className="mx-door"><ClipboardList aria-hidden />{t('schedule.prep')}</PlaceLink>}
      {cast && <PlaceLink to={{ kind: 'caster' }} query={{ match: m.slug }} className="mx-door" style={cast === 'claim' ? { color: 'var(--mark)' } : undefined}><Mic aria-hidden />{t(cast === 'claim' ? 'match.cast' : 'places.caster')}</PlaceLink>}
    </div>
  );
}

/** What the teams and viewers must know: a replay, a proposed new time, a draft penalty. */
function Notices({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const moved = proposalOf(m);
  const penalties = penaltiesOf(m);
  const first = m.replacesMatchId ? season.match(m.replacesMatchId) : null;
  const again = season.world.replaced.has(m.id) ? season.matches.find((x) => x.replacesMatchId === m.id) ?? null : null;
  const replaced = m.status === 'done' && season.world.replaced.has(m.id);
  const date = (x: SeasonMatch) => words(x.at ?? x.start, season.zone).date;
  if (moved === null && !penalties.length && !first && !replaced) return null;
  const w = moved === null ? null : words(moved, season.zone);
  return (
    <div className="mx-notices">
      {first && <PlaceLink to={first.place} className="mx-door"><RotateCcw aria-hidden />{t('match.replayOf', { date: date(first), score: `${first.scoreA}:${first.scoreB}` })}</PlaceLink>}
      {replaced && (again ? <PlaceLink to={again.place} className="mx-door"><RotateCcw aria-hidden />{t('match.replayedBy', { date: date(again) })}</PlaceLink> : <span className="mx-notice"><RotateCcw aria-hidden />{t('match.replayComing')}</span>)}
      {w && <span className="mx-notice"><CalendarClock aria-hidden />{t('match.proposed', { when: `${w.weekday} ${w.date}, ${w.time}` })}</span>}
      {penalties.map((p) => (
        <span key={p.teamId} className="mx-notice">
          <Gavel aria-hidden />
          <span>{t('match.penalty', { team: season.team(p.teamId)?.name ?? '', n: p.seconds, scope: p.games.length ? t('match.games', { n: p.games.length, list: p.games.join(', ') }) : t('match.series') })} <span style={{ color: 'var(--ink-muted)' }}>{t(`match.penaltyWhy.${p.reason}`)}</span></span>
        </span>
      ))}
    </div>
  );
}

/** A playoff match not over yet: where its winner (and loser) plays next. */
function Onward({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  if (m.status === 'done') return null;
  const to = [['match.winnerNext', m.nextWinner] as const, ['match.loserNext', m.nextLoser] as const].flatMap(([key, x]) => { const next = x ? season.match(x.matchId) : null; return next ? [{ key, next }] : []; });
  if (!to.length) return null;
  return (
    <p className="mx-onward">
      {to.map(({ key, next }) => {
        const w = next.at === null ? null : words(next.at, season.zone);
        return <PlaceLink key={key} to={next.place}>{t(key, { round: [matchContext(season, next), w ? `${w.weekday} ${w.date}, ${w.time}` : null].filter(Boolean).join(', ') })}</PlaceLink>;
      })}
    </p>
  );
}

/** `foot`: what the window itself adds under the match on a phone (its neighbours). */
export function MatchScreen({ id, foot, ...props }: ScreenProps & { id: string; foot?: React.ReactNode }) {
  const season = useSeason();
  const m = season.match(id);
  return m ? <Match m={m} foot={foot} /> : <NotFoundScreen {...props} />;
}

function Match({ m, foot }: { m: SeasonMatch; foot?: React.ReactNode }) {
  const season = useSeason();
  const boards = useBoards(m);
  const standins = standinsOf(season.world, m, boards.map((g) => [...g.a.rows, ...g.b.rows].map((r) => r.name)));
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  // A window too low for the match (a small laptop, a phone) says that it goes on.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const on = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 24);
    on();
    el.addEventListener('scroll', on, { passive: true });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener('scroll', on); ro.disconnect(); };
  }, []);
  return (
    <div className="mx">
      <div ref={scroller} className="mx-scroll nav-scroll">
        <div className="mx-in" data-games={boards.length}>
          <h1 data-screen-title tabIndex={-1} className="sr-only">{`${season.team(m.a)?.name ?? t('common.tbd')} – ${season.team(m.b)?.name ?? t('common.tbd')}`}</h1>
          <header className={cn('mx-poster', m.status === 'live' && 'mx-poster-live')}>
            <div className="mx-pair"><TeamSide m={m} side="a" /><Middle m={m} /><TeamSide m={m} side="b" /></div>
            <Doors m={m} />
            <Notices m={m} />
          </header>
          {boards.length ? <MatchGames boards={boards} standins={standins} /> : <MatchBefore m={m} standins={standins} />}
          {boards.length === 1 && <History m={m} />}
          <Onward m={m} />
          {foot}
        </div>
      </div>
      <button type="button" tabIndex={-1} aria-hidden={!more} className="mx-more" data-on={more ? '' : undefined} title={t('match.more')} onClick={() => scroller.current?.scrollBy({ top: scroller.current.clientHeight * 0.7, behavior: 'smooth' })}><ChevronDown aria-hidden /></button>
    </div>
  );
}
