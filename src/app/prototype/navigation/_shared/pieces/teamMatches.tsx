'use client';

// A team's matches (Drużyny): the next one first, then the rest, newest result first. An open series
// shows its games as both line-ups and leads to the match; when not all of them fit open, one is (the
// latest) and the others are one line each, which opens on a click while the open one closes, so the
// column keeps its height. The list turns by pages only when even the lines do not fit.

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import type { GameX } from '@/features/stats/domain/derive';
import { useNow, useSeason } from '../context';
import { standingOf } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import { matchContext } from '../season/rounds';
import type { Season, SeasonMatch } from '../season/season';
import { isDated } from '../season/units';
import { words } from '../season/time';
import { ROLES, type Team, type WorldGame } from '../season/world';
import { t } from '../text';
import { FitText, HeroIcon, HeroWide, Label, LiveDot, TeamCrest } from './basics';
import { untilText } from './matches';
import { resultColor } from './teamNumbers';
import { Tip, TipText } from './tip';

/** Upcoming and live first (soonest first), then played (newest first). */
export function teamMatchList(season: Season, teamId: string): SeasonMatch[] {
  const mine = season.matchesOf(teamId).filter((m) => m.status !== 'bye' && isDated(m));
  const ahead = mine.filter((m) => m.status !== 'done').sort((a, b) => (a.status === 'live' ? -1 : b.status === 'live' ? 1 : (a.at ?? Infinity) - (b.at ?? Infinity)));
  return [...ahead, ...mine.filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)];
}

const minutes = (g: WorldGame) => t('teamPage.min', { n: Math.max(1, Math.round((g.end - g.start) / 60_000)) });
const killsOf = (g: WorldGame, teamId: string) => (g.radiant === teamId ? [g.radiantKills, g.direKills] : [g.direKills, g.radiantKills]) as [number, number];
const wonBy = (g: WorldGame, teamId: string) => (g.radiantWin ? g.radiant : g.dire) === teamId;

/** Pages of a long list, quietly at the end of its heading. */
export function Turn({ page, pages, from, to, all, onChange }: { page: number; pages: number; from: number; to: number; all: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const arrow = (d: -1 | 1) => {
    const Icon = d < 0 ? ChevronLeft : ChevronRight;
    const off = d < 0 ? page === 0 : page >= pages - 1;
    return <button type="button" disabled={off} onClick={() => onChange(page + d)} aria-label={t(d < 0 ? 'teamPage.newer' : 'teamPage.older')} className="v9-turn"><Icon className="w-4 h-4" aria-hidden /></button>;
  };
  return <span className="inline-flex items-center gap-1 -my-2">{arrow(-1)}<span className="text-[12px] tabular-nums">{t('teamPage.pageOf', { from, to, all })}</span>{arrow(1)}</span>;
}

/** The round of a match; the group is the team's own, so it is left out. */
export const roundText = (season: Season, m: SeasonMatch): string => {
  const group = m.groupId ? season.world.groupById.get(m.groupId)?.name : null;
  return matchContext(season, m).split(', ').filter((x) => x !== group).join(', ');
};

/** The first row's height: the next match, or that it is not known yet. */
const NEXT = 96;

function NextRow({ m, team }: { m: SeasonMatch; team: Team }) {
  const season = useSeason();
  const now = useNow(30_000);
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  const us = m.a === team.id ? m.scoreA : m.scoreB;
  const them = m.a === team.id ? m.scoreB : m.scoreA;
  return (
    <li className="v9-row v9-row-next" data-live={live ? '' : undefined} style={{ height: NEXT }}>
      <PlaceLink to={m.place} className="v9-row-link-all" aria-label={t('teamPage.toMatch', { team: opp?.name ?? t('common.tbd') })} />
      <TeamCrest team={opp} size={56} />
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: live ? 'var(--live)' : 'var(--mark)' }}>
          {live && <LiveDot />}{live ? t('common.live') : t('teamPage.next')}
        </span>
        <span className="block my-0.5"><FitText text={opp?.name ?? t('common.tbd')} max={20} min={11} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink)' }} /></span>
        <span className="block text-[13px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink)' }}>
          {[w ? `${w.weekday} ${w.date}, ${w.time}` : t('schedule.toBeSet'), t('common.bo', { n: m.bestOf }), roundText(season, m)].filter(Boolean).join(' · ')}
        </span>
      </span>
      {live ? <span className="shrink-0 font-logik-extended-bold tabular-nums text-[30px] leading-none" style={{ color: 'var(--ink)' }}>{us}:{them}</span>
        : m.at !== null && <span className="shrink-0 font-logik-extended-bold tabular-nums text-[15px] whitespace-nowrap" style={{ color: 'var(--ink)' }}>{untilText(m.at, now)}</span>}
      <ChevronRight className="v9-ser-mark" aria-hidden />
    </li>
  );
}

/** Five heroes of one side, carry first. */
function Lineup({ game, teamId, dim, width, height }: { game: GameX | undefined; teamId: string; dim: boolean; width: number; height: number }) {
  const season = useSeason();
  const order = (pid: string) => { const i = ROLES.indexOf(season.world.playerById.get(pid)?.role as never); return i < 0 ? 9 : i; };
  const mine = (game?.perfs ?? []).filter((p) => p.tid === teamId && p.heroId > 0).sort((a, b) => order(a.pid) - order(b.pid));
  return (
    <span className="flex gap-[3px] shrink-0" style={{ opacity: dim ? 0.42 : 1 }}>
      {mine.map((p) => <Tip key={p.pid} passive tip={<TipText title={heroName(p.heroId)}>{p.player?.name ?? season.world.playerById.get(p.pid)?.name}</TipText>}>{width >= 28 ? <HeroWide heroId={p.heroId} width={width} className="block" style={{ height, aspectRatio: 'auto' }} /> : <HeroIcon heroId={p.heroId} size={width} className="block" />}</Tip>)}
    </span>
  );
}

/** A game: both line-ups with the kills between them; the winner lit, the loser greyed. */
function GameLine({ g, team, height, width }: { g: WorldGame; team: Team; height: number; width: number }) {
  const season = useSeason();
  const x = season.hasStats ? season.model.games.find((y) => y.id === g.id) : undefined;
  const [us, them] = killsOf(g, team.id);
  const won = wonBy(g, team.id);
  const other = g.radiant === team.id ? g.dire : g.radiant;
  const narrow = width < 480;
  const hero = Math.floor(Math.min(64, (height - 6) * (16 / 9), (width - (narrow ? 72 : 168)) / 10 - 3));

  const color = (w: boolean) => (w ? 'var(--mark)' : 'var(--ink-muted)');
  return (
    <span className="flex items-center" style={{ height }}>
      <span className="flex-1 min-w-0 flex items-center justify-between">
        <Lineup game={x} teamId={team.id} dim={!won} width={hero} height={height - 6} />
        <span className={cn('grid grid-cols-[1fr_auto_1fr] gap-x-1 shrink-0 font-logik-extended-bold tabular-nums', narrow ? 'w-[62px] text-[13px]' : 'w-[80px] text-[15px]')}>
          <span className="text-right" style={{ color: color(won) }}>{us}</span><span style={{ color: 'var(--ink-muted)' }}>–</span><span style={{ color: color(!won) }}>{them}</span>
          {narrow && <span className="col-span-3 text-center text-[11px] leading-tight font-sans font-normal" style={{ color: 'var(--ink-muted)' }}>{minutes(g)}</span>}
        </span>
        <Lineup game={x} teamId={other} dim={won} width={hero} height={height - 6} />
      </span>
      {!narrow && <span className="w-[56px] shrink-0 text-right text-[12.5px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{minutes(g)}</span>}
    </span>
  );
}

interface Shape { /** The line of a series. */ row: number; /** The room of an open series' games. */ games: number; /** Every series open, a game's line this tall. */ all: boolean; line: number; per: number }

const PAD = 12;
const ROW_MIN = 46;
/** What the longest list of the tournament holds: every team's list is drawn to its measure, so none moves when the team changes. */
function longest(season: Season): { n: number; games: number; played: number; most: number } {
  const out = { n: 1, games: 0, played: 0, most: 1 };
  const count = new Map<string, { n: number; games: number; played: number }>();
  for (const m of season.matches) {
    if (m.status === 'bye' || !isDated(m)) continue;
    out.most = Math.max(out.most, m.games.length);
    for (const id of [m.a, m.b]) {
      if (!id) continue;
      const c = count.get(id) ?? { n: 0, games: 0, played: 0 };
      c.n++; c.games += m.games.length; if (m.games.length) c.played++;
      count.set(id, c);
    }
  }
  for (const [id, c] of count) {
    out.n = Math.max(out.n, c.n - (season.nextOf(id) ? 1 : 0)); out.games = Math.max(out.games, c.games); out.played = Math.max(out.played, c.played);
  }
  return out;
}

/** Whether every series fits open, else one of them; how tall the lines are and how many a page holds. */
function shapeOf({ n, games, played, most }: ReturnType<typeof longest>, count: number, room: number | null): Shape {
  if (room === null) return { row: 58, games: most * 42 + PAD, line: 42, all: count <= 2, per: count <= 2 ? 2 : 8 };
  if (n * 54 + games * 44 + played * PAD <= room) {
    const row = Math.min(64, Math.floor(room * 0.12));
    return { row, games: 0, line: Math.min(62, Math.floor((room - n * (row + 1) - played * PAD) / Math.max(1, games))), all: true, per: n };
  }
  const open = Math.min(most * 48 + PAD, Math.round(room * 0.34));
  const per = Math.max(3, Math.floor((room - open) / ROW_MIN));
  return { row: Math.min(60, Math.floor((room - open) / Math.min(per, n)) - 1), games: open, line: 0, all: false, per };
}

function SeriesRow({ m, team, shape, open, width, onOpen }: { m: SeasonMatch; team: Team; shape: Shape; open: boolean; width: number; onOpen: () => void }) {
  const season = useSeason();
  const opp = season.opponent(m, team.id);
  const name = opp?.name ?? t('common.tbd');
  const w = m.at === null ? null : words(m.at, season.zone);
  const done = m.status === 'done';
  const score = m.scoreA === null ? null : m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`;
  const walkover = m.forfeit && !m.games.length;
  const when = [w ? (done ? w.date : `${w.weekday} ${w.date}, ${w.time}`) : done ? null : t('schedule.toBeSet'), walkover ? t('common.walkover') : roundText(season, m)].filter(Boolean).join(' · ');
  // Only a series with games has something to open; any other line leads to its match at once.
  const opens = m.games.length > 0 && !open;
  const narrow = width < 480;
  const Mark = opens ? ChevronDown : ChevronRight;
  const lines = shape.all ? shape.line : Math.min(60, (shape.games - PAD) / Math.max(1, m.games.length));
  return (
    <li className="v9-ser" data-open={open ? '' : undefined}>
      <PlaceLink to={m.place} aria-expanded={shape.all || !m.games.length ? undefined : open} aria-label={open || !m.games.length ? t('teamPage.toMatch', { team: name }) : name} className="v9-ser-link" onClick={(e) => { if (opens && !e.metaKey && !e.ctrlKey) { e.preventDefault(); onOpen(); } }}>
        <span className="flex items-center gap-3.5" style={{ height: shape.row }}>
          <TeamCrest team={opp} size={Math.min(40, shape.row - 12)} />
          <span className="flex-1 min-w-0">
            <FitText text={name} max={18} min={12} className="font-bold" style={{ color: 'var(--ink)' }} />
            {narrow && when && <span className="block text-[12.5px] tabular-nums leading-tight" style={{ color: 'var(--ink-muted)' }}>{when}</span>}
          </span>
          {!narrow && when && <span className="shrink-0 text-[13.5px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{when}</span>}
          {score && <span className="font-logik-extended-bold tabular-nums text-right shrink-0 text-[21px]" style={{ width: 54, color: resultColor(season.resultFor(m, team.id)) ?? 'var(--ink)' }}>{score}</span>}
          <Mark className="v9-ser-mark" aria-hidden />
        </span>
        {m.games.length > 0 && (
          <span className="v9-ser-body" aria-hidden={!open} style={{ height: open ? (shape.all ? m.games.length * lines + PAD : shape.games) : 0 }}>
            {m.games.map((g) => <GameLine key={g.id} g={g} team={team} height={lines} width={width} />)}
          </span>
        )}
      </PlaceLink>
    </li>
  );
}

/** `room`: how tall the list may be; without it the list is as tall as it needs. `width`: the column's. */
export function TeamMatches({ team, room = null, width = 520 }: { team: Team; room?: number | null; width?: number }) {
  const season = useSeason();
  const all = useMemo(() => teamMatchList(season, team.id), [season, team.id]);
  const coming = season.nextOf(team.id);
  const next = coming && isDated(coming) ? coming : all.find((m) => m.status !== 'done') ?? null;
  const rest = next ? all.filter((m) => m.id !== next.id) : all;
  // Between rounds the opponent is not known yet, though the team still plays.
  const waiting = !next && season.drawn && season.phase !== 'over' && !standingOf(season, team)?.out && (season.has.swiss || season.phase === 'bracket' || !season.stageOver);
  const most = useMemo(() => longest(season), [season]);
  const shape = shapeOf(most, rest.length, room === null ? null : room - (season.phase === 'over' ? 0 : NEXT + 1) - 4);
  // What is open and which page, of this team only: another team starts from its own latest.
  const [seen, setSeen] = useState<{ team: string; page: number; open: string | null }>({ team: team.id, page: 0, open: null });
  const own = seen.team === team.id ? seen : { team: team.id, page: 0, open: null };
  const pages = Math.max(1, Math.ceil(rest.length / shape.per));
  const pg = Math.min(own.page, pages - 1);
  const shown = rest.slice(pg * shape.per, pg * shape.per + shape.per);
  const open = shown.find((m) => m.id === own.open)?.id ?? shown.find((m) => m.games.length)?.id;
  return (
    <section className="min-w-0">
      <Label color="var(--team)" right={pages > 1 ? <Turn page={pg} pages={pages} from={pg * shape.per + 1} to={pg * shape.per + shown.length} all={rest.length} onChange={(page) => setSeen({ team: team.id, page, open: null })} /> : undefined}>{t('team.matches')}</Label>
      {!all.length && !waiting && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noMatches')}</p>}
      <ul key={`${team.id}:${pg}`} className="-mt-2 v9-fadein">
        {next && <NextRow m={next} team={team} />}
        {waiting && <li className="v9-row" style={{ height: NEXT, color: 'var(--ink-muted)' }}><span className="text-[14px]">{t(coming ? 'teamPage.nextUndated' : 'teamPage.nextUnknown')}</span></li>}
        {shown.map((m) => <SeriesRow key={m.id} m={m} team={team} shape={shape} open={m.games.length > 0 && (shape.all || m.id === open)} width={width} onOpen={() => setSeen({ team: team.id, page: pg, open: m.id })} />)}
      </ul>
    </section>
  );
}
