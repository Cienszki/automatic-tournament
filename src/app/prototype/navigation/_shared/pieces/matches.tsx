'use client';

// Matches and tables in small: rows, one-liners, the countdown, a short table, a record.

import React, { useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import { useNow, useSeason } from '../context';
import { liveGameOf, type LiveGame } from '../fixtures/live';
import { PlaceLink } from '../nav';
import type { SeasonRecord } from '../season/numbers';
import { roundOf } from '../season/rounds';
import type { SeasonMatch, Table } from '../season/season';
import { DAY, HOUR, MINUTE, words } from '../season/time';
import type { Team } from '../season/world';
import { t } from '../text';
import { FitText, HeroWide, LiveBadge, LiveDot, PlayerAvatar, TeamCrest } from './basics';

/** "za 2 dni", "za 3 godz.", "za 25 min", "teraz". */
export function untilText(at: number, now: number): string {
  const diff = at - now;
  if (diff <= 0) return t('common.now');
  if (diff < HOUR) return t('common.inTime', { time: t('common.minutes', { n: Math.max(1, Math.round(diff / MINUTE)) }) });
  if (diff < 36 * HOUR) return t('common.inTime', { time: t('common.hours', { n: Math.round(diff / HOUR) }) });
  return t('common.inTime', { time: t('common.days', { n: Math.round(diff / DAY) }) });
}

const two = (n: number) => String(n).padStart(2, '0');
export const clockText = (seconds: number): string => `${Math.floor(seconds / 60)}:${two(seconds % 60)}`;

/** A ticking countdown: days, then hours and minutes, then minutes and seconds. */
export function Countdown({ to, className }: { to: number; className?: string }) {
  const now = useNow(1000);
  const left = Math.max(0, Math.floor((to - now) / 1000));
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  const text = left === 0 ? t('common.now') : d > 1 ? t('common.days', { n: d }) : d * 24 + h > 0 ? `${d * 24 + h}:${two(m)}:${two(left % 60)}` : `${two(m)}:${two(left % 60)}`;
  return <span className={cn('tabular-nums', className)} role="timer">{text}</span>;
}

/** The game that is on in a match, moving with the clock; null between games. */
export function useLiveGame(m: SeasonMatch | null | undefined): LiveGame | null {
  const season = useSeason();
  const now = useNow(1000);
  return m?.status === 'live' ? liveGameOf(season.world.matchById.get(m.id), now) : null;
}

/** A side's name: the team, or where it comes from in plain words ("Zwycięzca półfinału"), or "Do ustalenia". */
export function useSideName(m: SeasonMatch, side: 'a' | 'b'): { team: Team | null; text: string } {
  const season = useSeason();
  const team = season.team(m[side]);
  if (team) return { team, text: team.name };
  if (m.status === 'bye') return { team: null, text: t('match.bye') };
  const feeder = side === 'a' ? m.feederA : m.feederB;
  const from = feeder ? season.world.matchById.get(feeder.matchId) : null;
  if (!feeder || !from) return { team: null, text: t('common.tbd') };
  return { team: null, text: t(feeder.result === 'winner' ? 'match.winnerOfRound' : 'match.loserOfRound', { round: roundOf(from, season) }) };
}

/**
 * A team's name in the theme's heading font, as large as it fits: on one line, or, when that would make
 * it too small, on two lines between words. Never cut and never broken inside a word. Its largest size
 * is `max`, or `share` of the row's line height (`--s`), so a container query can resize a row. The text's own
 * box is watched too, because the theme's (wider) font may arrive after the first measure.
 */
export function Name({ text, max: asked, share = 0.62, wrapAt = 0.5, className, style }: { text: string; max?: number; share?: number; /** How far one line may shrink before it becomes two. */ wrapAt?: number; className?: string; style?: React.CSSProperties }) {
  const box = useRef<HTMLSpanElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const inner = ink.current;
    if (!el || !inner) return;
    const fit = () => {
      const room = el.clientWidth;
      if (!room) return;
      const max = asked ?? Math.round((parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 30) * share);
      const set = (px: number, wrap: boolean) => { inner.style.fontSize = `${px}px`; inner.style.whiteSpace = wrap ? 'normal' : 'nowrap'; };
      set(max, false);
      const wide = inner.offsetWidth;
      if (wide <= room) return;
      const one = Math.floor(((max * room) / wide) * 2) / 2 - 0.5;
      if (one >= max * wrapAt || !text.includes(' ')) { set(one, false); return; }
      for (let px = Math.round(max * Math.max(0.7, wrapAt)); px > one; px -= 0.5) {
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
  }, [text, asked, share, wrapAt]);
  return <span ref={box} className={cn('block w-full leading-[1.02]', className)} style={style}><span ref={ink} className="inline-block max-w-none align-top">{text}</span></span>;
}

function Side({ m, side, right, size, nameSize, record }: { m: SeasonMatch; side: 'a' | 'b'; right?: boolean; size: number; nameSize: number; record?: string }) {
  const { team, text } = useSideName(m, side);
  const id = m[side];
  const done = m.status === 'done';
  const won = done && m.winnerId === id && id !== null;
  const lost = done && m.winnerId !== null && m.winnerId !== id;
  return (
    <span className={cn('min-w-0 flex items-center gap-2.5 self-stretch px-2', right && 'flex-row-reverse text-right')}
      style={{ opacity: lost ? 0.5 : 1, background: won ? `linear-gradient(to ${right ? 'left' : 'right'}, color-mix(in srgb, var(--mark) 16%, transparent), transparent)` : undefined }}>
      <TeamCrest team={team} size={size} />
      <span className="flex-1 min-w-0">
        <FitText text={text} max={nameSize} min={10} lines={2} className="font-logik-extended-bold uppercase" style={{ color: won ? 'var(--mark)' : team ? 'var(--ink)' : 'var(--ink-muted)' }} />
        {record && <span className="block text-[11px] tabular-nums leading-tight" style={{ color: 'var(--ink-muted)' }}>{record}</span>}
      </span>
    </span>
  );
}

function Score({ m, size }: { m: SeasonMatch; size: number }) {
  if (m.scoreA === null || m.scoreB === null) return <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--ink-muted)' }}>{t('common.bo', { n: m.bestOf })}</span>;
  const color = (id: string | null) => (m.status === 'done' && m.winnerId === id && id ? 'var(--mark)' : m.status === 'live' ? 'var(--ink)' : 'var(--ink-muted)');
  return (
    <span className="font-logik-extended-bold tabular-nums leading-none whitespace-nowrap" style={{ fontSize: size }}>
      <span style={{ color: color(m.a) }}>{m.scoreA}</span><span className="mx-1" style={{ color: 'var(--ink-muted)' }}>:</span><span style={{ color: color(m.b) }}>{m.scoreB}</span>
    </span>
  );
}

export interface MatchRowProps {
  match: SeasonMatch;
  /** A word above the row: a group, a bracket code. */
  tag?: string;
  /** Show the date under the time. */
  showDay?: boolean;
  /** Records going in, per side. */
  records?: { a: string; b: string };
  className?: string;
}

/** A match as one hairline row, the way the live Terminarz draws it. On a narrow pane the teams stack, so no name ever breaks by letters. */
export function MatchRow({ match: m, tag, showDay = true, records, className }: MatchRowProps) {
  const season = useSeason();
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  const replayed = m.status === 'done' && season.world.replaced.has(m.id);
  const bar = live ? 'var(--live)' : m.status === 'done' ? 'var(--line-strong)' : 'var(--line)';
  const extra = replayed ? t('schedule.replayed') : m.kind === 'showmatch' ? t('schedule.showmatch') : m.kind === 'tiebreak' ? t('schedule.extra') : m.kind === 'rematch' ? t('schedule.rematch') : null;
  return (
    <PlaceLink to={m.place} className={cn('group flex items-stretch gap-3 min-h-[60px] py-1 transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-inset ring-[var(--accent)]', className)} style={{ borderBottom: '1px solid var(--line)', opacity: replayed ? 0.5 : undefined }}>
      <span className={cn('w-[3px] my-1.5 shrink-0', live && 'nav-live-dot')} style={{ background: bar }} />
      <span className="w-[62px] shrink-0 flex flex-col justify-center leading-tight">
        {live ? <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--live)' }}>{t('common.live')}</span>
          : w ? <><span className="text-[14px] font-bold tabular-nums" style={{ color: m.status === 'done' ? 'var(--ink-muted)' : 'var(--ink)' }}>{w.time}</span>{showDay && <span className="text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.weekday} {w.date}</span>}</>
            : <span className="text-[11px] leading-tight" style={{ color: 'var(--ink-muted)' }}>{m.status === 'done' ? '' : m.deadline ? t('schedule.until', { date: words(m.deadline, season.zone).date }) : t('schedule.toBeSet')}</span>}
      </span>
      <span className="flex-1 min-w-0 flex flex-col justify-center pr-1">
        {(tag || m.forfeit || extra) && (
          <span className="flex flex-wrap justify-start min-[480px]:justify-center gap-x-2 px-2 text-[10px] uppercase tracking-[0.16em] leading-snug">
            {tag && <span style={{ color: 'var(--ink-muted)' }}>{tag}</span>}
            {extra && <span style={{ color: 'var(--ink-heading)' }}>{extra}</span>}
            {m.forfeit && <span style={{ color: 'var(--ink-muted)' }}>{t('common.walkover')}</span>}
          </span>
        )}
        {/* Wide: two sides and the score between them. */}
        <span className="hidden min-[480px]:grid grid-cols-[minmax(0,1fr)_58px_minmax(0,1fr)] items-stretch gap-1 min-h-[42px]">
          <Side m={m} side="a" right size={28} nameSize={13} record={records?.a} />
          <span className="flex items-center justify-center"><Score m={m} size={19} /></span>
          <Side m={m} side="b" size={28} nameSize={13} record={records?.b} />
        </span>
        {/* Narrow: one team above the other, each with its score. */}
        <span className="min-[480px]:hidden flex flex-col">
          {(['a', 'b'] as const).map((s) => (
            <span key={s} className="grid grid-cols-[minmax(0,1fr)_auto] items-center min-h-[34px]">
              <Side m={m} side={s} size={22} nameSize={13} />
              <span className="pr-2 font-logik-extended-bold tabular-nums text-[15px]" style={{ color: m.winnerId && m.winnerId === m[s] ? 'var(--mark)' : 'var(--ink-muted)' }}>
                {s === 'a' && m.scoreA === null ? t('common.bo', { n: m.bestOf }) : (s === 'a' ? m.scoreA : m.scoreB) ?? ''}
              </span>
            </span>
          ))}
        </span>
      </span>
    </PlaceLink>
  );
}

/** A match in one line: crest, name, score or time, name, crest. For bars, tickers and cards. */
export function MatchLine({ match: m, className, names = 'full', size = 20 }: { match: SeasonMatch; className?: string; names?: 'full' | 'tag' | 'none'; size?: number }) {
  const season = useSeason();
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const short = (x: { team: Team | null; text: string }) => (names === 'tag' ? x.team?.tag || x.team?.name.slice(0, 4) || '?' : x.text);
  const w = m.at === null ? null : words(m.at, season.zone);
  return (
    <PlaceLink to={m.place} className={cn('inline-flex items-center gap-2 min-w-0 max-w-full hover:underline underline-offset-4', className)}>
      {m.status === 'live' && <LiveDot />}
      <TeamCrest team={a.team} size={size} alt={names === 'none' ? a.text : ''} />
      {names !== 'none' && <span className="truncate">{short(a)}</span>}
      <span className="font-logik-extended-bold tabular-nums shrink-0" style={{ color: 'var(--ink-heading)' }}>{m.scoreA !== null ? `${m.scoreA}:${m.scoreB}` : w ? w.time : t('common.vs')}</span>
      {names !== 'none' && <span className="truncate">{short(b)}</span>}
      <TeamCrest team={b.team} size={size} alt={names === 'none' ? b.text : ''} />
    </PlaceLink>
  );
}

/** The live match's game: which one, its clock and kills. Empty between games. */
export function LiveScore({ match, className }: { match: SeasonMatch; className?: string }) {
  const game = useLiveGame(match);
  if (!game) return <LiveBadge className={className} />;
  const aRadiant = game.radiantId === match.a;
  const [a, b] = aRadiant ? [game.radiantKills, game.direKills] : [game.direKills, game.radiantKills];
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LiveBadge>{t('match.game', { n: game.number })}</LiveBadge>
      <span className="tabular-nums text-[13px]" style={{ color: 'var(--ink-muted)' }}>{clockText(game.clock)}</span>
      <span className="font-logik-extended-bold tabular-nums" style={{ color: 'var(--ink-heading)' }}>{a} : {b}</span>
    </span>
  );
}

/** The top of a table in small; each row leads to its team. */
export function MiniTable({ table, rows = 5, around, title = true, className }: { table: Table; rows?: number; /** A team id to keep in view. */ around?: string | null; title?: boolean; className?: string }) {
  const at = around ? table.rows.findIndex((r) => r.team.id === around) : -1;
  const from = at >= rows ? Math.min(at - Math.floor(rows / 2), table.rows.length - rows) : 0;
  return (
    <div className={className}>
      {title && <PlaceLink to={table.group.place} className="inline-block font-logik-extended-bold uppercase text-sm tracking-wide mb-1 hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{table.group.name}</PlaceLink>}
      <ol>
        {table.rows.slice(Math.max(0, from), Math.max(0, from) + rows).map((r) => (
          <li key={r.team.id} style={{ borderTop: '1px solid var(--line)', background: r.team.id === around ? 'var(--accent-wash)' : undefined }}>
            <PlaceLink to={r.team.place} className="flex items-center gap-2.5 py-1.5 px-1 hover:bg-[var(--wash)]">
              <span className="w-5 text-right tabular-nums text-[13px]" style={{ color: 'var(--ink-muted)' }}>{r.place}</span>
              <TeamCrest team={r.team} size={22} />
              <span className="flex-1 min-w-0 truncate text-[14px]">{r.team.name}</span>
              <span className="font-logik-extended-bold tabular-nums text-[15px]" style={{ color: 'var(--ink-heading)' }}>{r.points}</span>
            </PlaceLink>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A record: the number, whose it is, on which hero. */
export function RecordCard({ record: r, className }: { record: SeasonRecord; className?: string }) {
  return (
    <PlaceLink to={r.place} className={cn('group relative block overflow-hidden', className)} style={{ background: '#0b0b10', color: '#fff' }}>
      <HeroWide heroId={r.heroId} width="100%" className="absolute inset-0 h-full opacity-50 transition-transform duration-500 group-hover:scale-105" style={{ aspectRatio: 'auto', height: '100%' }} />
      <span className="absolute inset-0" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,.85), rgba(0,0,0,.15))' }} aria-hidden />
      <span className="relative flex h-full min-h-[9rem] flex-col justify-end p-4">
        <span className="text-[13px] text-white/75">{r.label}</span>
        <span className="font-logik-extended-bold tabular-nums leading-none text-4xl">{r.text}</span>
        <span className="mt-2 flex items-center gap-2 min-w-0 text-sm"><PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={24} /><span className="truncate font-bold">{r.name}</span>{r.heroId > 0 && <span className="truncate text-white/70">{heroName(r.heroId)}</span>}</span>
      </span>
    </PlaceLink>
  );
}
