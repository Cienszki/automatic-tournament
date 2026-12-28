'use client';

// What the posters of Terminarz share (SchedulePoster.tsx, ScheduleWeek.tsx, ScheduleDivisions.tsx):
// a match's colours, its line of quiet facts, and the fixture as two lines of type, one per team.

import { CalendarClock, Mic } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { proposalOf } from '../../_shared/fixtures/schedule';
import { PlaceLink } from '../../_shared/nav';
import { LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import { streamHref, useCastable, useCastersOf } from '../../_shared/pieces/casters';
import { TwitchIcon } from '../../_shared/pieces/links';
import { useLiveGame, useSideName } from '../../_shared/pieces/matches';
import { roundName } from '../../_shared/season/rounds';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import './schedule.css';

export const won = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m[side] && m.winnerId === m[side];
export const lost = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m.winnerId && m.winnerId !== m[side];
/** A loser's grey (a light theme's muted ink is nearly as dark as its text, so it is mixed here). */
export const GREY = 'color-mix(in srgb, var(--ink) 50%, transparent)';
/** Winners in the theme's colour, losers greyed, a match to come in plain text, a live one bright. */
export const inkOf = (m: SeasonMatch, side: 'a' | 'b') =>
  won(m, side) ? 'var(--mark)' : lost(m, side) ? GREY : m.status === 'live' ? 'var(--ink-title)' : 'color-mix(in srgb, var(--ink) 88%, transparent)';

/**
 * A team's name in the theme's heading font, as large as it fits: on one line, or, when that would make
 * it too small, on two lines between words. Never cut and never broken inside a word. Its largest size
 * is `share` of the row's line height (`--s`), so a container query can resize a row. The text's own
 * box is watched too, because the theme's (wider) font may arrive after the first measure.
 */
export function Name({ text, share = 0.62, className, style }: { text: string; share?: number; className?: string; style?: React.CSSProperties }) {
  const box = useRef<HTMLSpanElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const inner = ink.current;
    if (!el || !inner) return;
    const fit = () => {
      const room = el.clientWidth;
      if (!room) return;
      const max = Math.round((parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 30) * share);
      const set = (px: number, wrap: boolean) => { inner.style.fontSize = `${px}px`; inner.style.whiteSpace = wrap ? 'normal' : 'nowrap'; };
      set(max, false);
      const wide = inner.offsetWidth;
      if (wide <= room) return;
      const one = Math.floor(((max * room) / wide) * 2) / 2 - 0.5;
      if (one >= max * 0.5 || !text.includes(' ')) { set(one, false); return; }
      for (let px = Math.round(max * 0.7); px > one; px -= 0.5) {
        set(px, true);
        if (inner.scrollWidth <= room && inner.offsetHeight <= px * 2.2) return;
      }
      set(one, false);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    ro.observe(inner);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [text, share, style?.textAlign]);
  return <span ref={box} className={cn('block w-full leading-[1.02]', className)} style={style}><span ref={ink} className="inline-block max-w-none align-top">{text}</span></span>;
}

/** A match's group or playoff stage, in plain words; nothing when the tab already says it (a Swiss round). */
export function stageOf(season: Season, m: SeasonMatch): string | null {
  if (m.stageKind === 'bracket') return roundName(m, season);
  if (season.format === 'swiss' || m.kind === 'showmatch') return null;
  return m.groupId && season.has.groups ? season.world.groupById.get(m.groupId)?.name ?? null : null;
}

/** The match of the visitor's own team that comes next (never the one that is on); null for anybody else. */
export function useMyNext(): SeasonMatch | null {
  const season = useSeason();
  const team = useMyTeam();
  if (!team) return null;
  return season.matchesOf(team.id).filter((m) => m.status === 'upcoming').sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity))[0] ?? null;
}

/**
 * "Twój następny mecz" when it stands on another tab than the one shown (on this one its own row says
 * so): one quiet line with the opponent and the time, or the day by which it must be played.
 */
export function MyNextLine({ shown }: { shown: readonly SeasonMatch[] }) {
  const season = useSeason();
  const team = useMyTeam();
  const t = useTranslations('v9');
  const m = useMyNext();
  if (!m || !team || shown.some((x) => x.id === m.id)) return null;
  const other = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const when = w ? `${w.weekday} ${w.date}, ${w.time}` : m.deadline ? shared('schedule.until', { date: words(m.deadline, season.zone).date }) : shared('schedule.toBeSet');
  return (
    <div className="v9-zoom pt-3 px-4 lg:px-0 text-[14px]">
      <PlaceLink to={m.place} className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5 hover:underline underline-offset-4 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm">
        <span style={{ color: 'var(--mark)' }} className="font-bold">{t('plakat.mine')}</span>
        {other && <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--ink)' }}><TeamCrest team={other} size={18} />{other.name}</span>}
        <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{when}</span>
      </PlaceLink>
    </div>
  );
}

/** A replayed match: another one took its place. */
export const isReplayed = (season: Season, m: SeasonMatch) => m.status === 'done' && season.world.replaced.has(m.id);

/** "Dodatkowy mecz", "Showmatch", "Powtórka", "Powtórzony". */
export function kindOf(season: Season, m: SeasonMatch): string | null {
  if (isReplayed(season, m)) return shared('schedule.replayed');
  return m.kind === 'tiebreak' ? shared('schedule.extra') : m.kind === 'showmatch' ? shared('schedule.showmatch') : m.kind === 'rematch' ? shared('schedule.rematch') : null;
}

/** "Na żywo · gra 2", in the theme's live colour. */
export function LiveLabel({ m, size = 13 }: { m: SeasonMatch; size?: number }) {
  const t = useTranslations('v9');
  const game = useLiveGame(m);
  return (
    <span className="inline-flex items-center gap-2 font-bold uppercase tracking-[0.14em] whitespace-nowrap" style={{ color: 'var(--live)', fontSize: size }}>
      <LiveDot className="!w-2.5 !h-2.5" />{game ? t('plakat.liveGame', { n: game.number }) : shared('common.live')}
    </span>
  );
}

const ACT = 'relative z-[1] pointer-events-auto inline-flex items-center gap-1.5 font-bold hover:underline underline-offset-4 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm';

/**
 * The quiet line of a match: what is said nowhere else in its row. `day`: with its weekday and date
 * (a round's poster); `time`: with its hour (when the score stands where the hour would).
 */
export function Facts({ m, day, time, stage = true, className }: { m: SeasonMatch; day?: boolean; time?: boolean; stage?: boolean; className?: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const { tournament } = useTournament();
  const castable = useCastable();
  const casters = useCastersOf()(m);
  const mine = useMyNext();
  const live = m.status === 'live';
  const w = m.at === null ? null : words(m.at, season.zone);
  const kind = kindOf(season, m);
  const stream = casters.find((c) => c.main)?.stream;
  const watch = stream ? streamHref(stream) : tournament?.twitchUrl;
  const plain = [
    day && w && !live ? `${w.weekday} ${w.date}` : null, time && w && !live ? w.time : null, stage ? stageOf(season, m) : null,
    m.status === 'upcoming' ? shared('common.bo', { n: m.bestOf }) : null, m.forfeit ? shared('common.walkover').toLowerCase() : null,
  ].filter(Boolean).join(' · ');
  return (
    <span className={cn('v9-facts', className)}>
      {live && <LiveLabel m={m} size={12} />}
      {mine?.id === m.id && <span className="font-bold" style={{ color: 'var(--mark)' }}>{t('plakat.mine')}</span>}
      {plain && <span className="tabular-nums">{plain}</span>}
      {kind && <span className="font-bold" style={{ color: isReplayed(season, m) ? undefined : 'var(--ink-heading)' }}>{kind}</span>}
      {proposalOf(m) !== null && <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--ink-heading)' }}><CalendarClock className="w-3.5 h-3.5" aria-hidden />{shared('schedule.moved')}</span>}
      {casters.length > 0 && m.status !== 'done' && (
        <span className="inline-flex items-center gap-1" title={shared('schedule.cast', { names: casters.map((c) => c.name).join(', ') })}><Mic className="w-3.5 h-3.5 shrink-0" aria-hidden />{casters.map((c) => c.name).join(', ')}</span>
      )}
      {castable(m) === 'claim' && <PlaceLink to={{ kind: 'caster' }} query={{ match: m.slug }} className={ACT} style={{ color: 'var(--mark)' }}><Mic className="w-3.5 h-3.5" aria-hidden />{t('plakat.cast')}</PlaceLink>}
      {live && watch && <a href={watch} target="_blank" rel="noopener noreferrer" className={ACT} style={{ color: 'var(--ink-title)' }}><TwitchIcon width={13} height={13} />{t('plakat.watch')}</a>}
    </span>
  );
}

/**
 * A fixture as two lines of type: the result (or the hour) first, then the crests and the names, and
 * under them the quiet facts. `size` is a line's height (px); the whole block is one link to the match.
 */
export function Fixture({ m, size, day, stage, tone }: { m: SeasonMatch; size: number; day?: boolean; stage?: boolean; /** On a phone, how large it stands. */ tone?: 'live' | 'loud' }) {
  const season = useSeason();
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const w = m.at === null ? null : words(m.at, season.zone);
  const scored = m.scoreA !== null && m.scoreB !== null;
  const digit = (s: 'a' | 'b') => (won(m, s) ? 'var(--mark)' : lost(m, s) ? GREY : m.status === 'live' ? 'var(--ink-title)' : 'var(--ink)');
  return (
    <div className="v9-fx" data-status={m.status} data-scored={scored ? '' : undefined} data-tone={tone} data-replayed={isReplayed(season, m) ? '' : undefined} style={{ '--s': `${size}px` } as React.CSSProperties}>
      <PlaceLink to={m.place} aria-label={`${a.text} – ${b.text}`} className="v9-fx-link" />
      <div className="v9-fx-in">
        {!scored && (
          <span className="v9-fx-time font-logik-extended-bold tabular-nums">
            {w ? w.time : <span className="v9-fx-tbd">{m.deadline ? shared('schedule.until', { date: words(m.deadline, season.zone).date }) : shared('schedule.toBeSet')}</span>}
          </span>
        )}
        {(['a', 'b'] as const).map((s) => {
          const x = s === 'a' ? a : b;
          return (
            <span key={s} className="v9-fx-side" data-lost={lost(m, s) ? '' : undefined}>
              {scored && <span className="v9-fx-digit font-logik-extended-bold tabular-nums" style={{ color: digit(s) }}>{s === 'a' ? m.scoreA : m.scoreB}</span>}
              <TeamCrest team={x.team} size={Math.round(size * 0.9)} className="v9-fx-crest" />
              <span className="min-w-0 flex-1"><Name text={x.text} className="font-logik-extended-bold uppercase" style={{ color: inkOf(m, s) }} /></span>
            </span>
          );
        })}
        <Facts m={m} day={day} time={scored} stage={stage} />
      </div>
    </div>
  );
}

/**
 * The room a poster has: from its top to the bottom of the window, in its own (unzoomed) pixels, and
 * the frame's large-window zoom (`--v9-z`, klasyka.css). Measured from the window, not from the poster,
 * so the rows never grow the page they are sized to fill. 800 px and 1 until the page has drawn.
 */
export function useRoom(ref: React.RefObject<HTMLElement>): { h: number; z: number } {
  const [room, setRoom] = useState({ h: 800, z: 1 });
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const z = parseFloat(getComputedStyle(el).getPropertyValue('--v9-z')) || 1;
      const h = Math.round((window.innerHeight - el.getBoundingClientRect().top - window.scrollY) / z);
      setRoom((r) => (r.h === h && r.z === z ? r : { h, z }));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref]);
  return room;
}
