'use client';

// A team's matches (Drużyny): the next one first, then what was played, each series with its games.
// The room decides how much a series shows: with a few, every game is a line with both line-ups; with
// many, a game is its kills and length beside the series' score, and the list turns by pages.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import type { GameX } from '@/features/stats/domain/derive';
import { useNow, useSeason } from '../context';
import { standingOf } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import { matchContext } from '../season/rounds';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { ROLES, type Team, type WorldGame } from '../season/world';
import { t } from '../text';
import { FitText, HeroIcon, HeroWide, Label, LiveDot, TeamCrest } from './basics';
import { untilText } from './matches';
import { resultColor } from './teamNumbers';
import { Tip, TipText } from './tip';

/** Upcoming and live first (soonest first), then played (newest first). */
export function teamMatchList(season: Season, teamId: string): SeasonMatch[] {
  const mine = season.matchesOf(teamId).filter((m) => m.status !== 'bye');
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

/** The round of a match; the group is the team's own, and the header names it. */
const roundText = (season: Season, m: SeasonMatch): string => {
  const group = m.groupId ? season.world.groupById.get(m.groupId)?.name : null;
  return matchContext(season, m).split(', ').filter((x) => x !== group).join(', ');
};

/** The opponent's name, which leads to that team; the row around it leads to the match. */
function Opponent({ team, name, max, lines = 1, strong, block }: { team: Team | null; name: string; max: number; lines?: number; strong?: boolean; block?: boolean }) {
  const text = <FitText text={name} max={max} min={11} lines={lines} className={strong ? 'font-logik-extended-bold uppercase' : 'font-semibold'} style={{ color: strong ? 'var(--ink-heading)' : 'var(--ink)' }} />;
  if (!team) return text;
  return <PlaceLink to={team.place} className={cn('v9-row-over hover:underline underline-offset-4 decoration-2 min-w-0', block ? 'block' : 'block w-fit max-w-full')}>{text}</PlaceLink>;
}
function Crest({ team, size }: { team: Team | null; size: number }) {
  if (!team) return <TeamCrest team={null} size={size} />;
  return <PlaceLink to={team.place} tabIndex={-1} aria-label={team.name} className="v9-row-over v9-row-crest shrink-0"><TeamCrest team={team} size={size} /></PlaceLink>;
}

function NextRow({ m, team, height, width }: { m: SeasonMatch; team: Team; height: number; width: number }) {
  const season = useSeason();
  const now = useNow(30_000);
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const live = m.status === 'live';
  const us = m.a === team.id ? m.scoreA : m.scoreB;
  const them = m.a === team.id ? m.scoreB : m.scoreA;
  const place = roundText(season, m);
  return (
    <li className="v9-row v9-row-next" data-live={live ? '' : undefined} style={{ minHeight: height }}>
      <PlaceLink to={m.place} className="v9-row-link-all" aria-label={t('teamPage.toMatch', { team: opp?.name ?? t('common.tbd') })} />
      <Crest team={opp} size={Math.min(68, Math.round(height * 0.56))} />
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: live ? 'var(--live)' : 'var(--mark)' }}>
          {live && <LiveDot />}{live ? t('common.live') : t('teamPage.next')}
        </span>
        <span className="block my-0.5"><Opponent team={opp} name={opp?.name ?? t('common.tbd')} max={20} strong /></span>
        <span className="block text-[13px] tabular-nums" style={{ color: 'var(--ink)' }}>
          {[w ? `${w.weekday} ${w.date}, ${w.time}` : t('schedule.toBeSet'), t('common.bo', { n: m.bestOf }), place].filter(Boolean).join(' · ')}
        </span>
      </span>
      {live && width >= 480 && m.games.length > 0 && <span className="flex shrink-0 gap-1">{m.games.map((g) => <GameCell key={g.id} g={g} m={m} team={team} opp={opp?.name ?? ''} wide={width >= 560} />)}</span>}
      <span className="shrink-0 flex flex-col items-end gap-1">
        {live ? <span className="font-logik-extended-bold tabular-nums text-[30px] leading-none" style={{ color: 'var(--ink-heading)' }}>{us}:{them}</span>
          : m.at !== null && <span className="font-logik-extended-bold tabular-nums text-[15px] whitespace-nowrap" style={{ color: 'var(--ink-heading)' }}>{untilText(m.at, now)}</span>}
        <span className="v9-row-more" aria-hidden>{width >= 440 && t('teamPage.details')}<ChevronRight className="w-3.5 h-3.5" /></span>
      </span>
    </li>
  );
}

/** A game among many: its kills over its length, with the live site's win bar. */
function GameCell({ g, m, team, opp, wide }: { g: WorldGame; m: SeasonMatch; team: Team; opp: string; wide: boolean }) {
  const [us, them] = killsOf(g, team.id);
  const won = wonBy(g, team.id);
  return (
    <Tip passive className="v9-row-over" tip={<TipText title={t('match.game', { n: g.number })}>{t('teamPage.killsTip', { us: team.name, them: opp, a: us, b: them })}</TipText>}>
      <PlaceLink to={m.place} tabIndex={-1} className={cn('flex items-stretch gap-1.5 text-left', wide ? 'w-[68px]' : 'w-[62px]')}>
        <span className="w-[3px] shrink-0 my-[2px]" style={{ background: won ? 'var(--mark)' : 'var(--line-strong)' }} />
        <span className="leading-tight tabular-nums">
          <span className="block text-[13px] font-bold whitespace-nowrap" style={{ color: won ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{us}–{them}</span>
          <span className="block text-[11.5px] whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{minutes(g)}</span>
        </span>
      </PlaceLink>
    </Tip>
  );
}

/** Five heroes of one side, carry first. */
function Lineup({ game, teamId, dim, width, height }: { game: GameX | undefined; teamId: string; dim: boolean; width: number; height: number }) {
  const season = useSeason();
  const order = (pid: string) => { const i = ROLES.indexOf(season.world.playerById.get(pid)?.role as never); return i < 0 ? 9 : i; };
  const mine = (game?.perfs ?? []).filter((p) => p.tid === teamId).sort((a, b) => order(a.pid) - order(b.pid));
  return (
    <span className="flex gap-[3px] shrink-0" style={{ opacity: dim ? 0.42 : 1 }}>
      {mine.map((p) => <Tip key={p.pid} passive tip={<TipText title={heroName(p.heroId)}>{p.player?.name ?? season.world.playerById.get(p.pid)?.name}</TipText>}>{width >= 28 ? <HeroWide heroId={p.heroId} width={width} className="block" style={{ height, aspectRatio: 'auto' }} /> : <HeroIcon heroId={p.heroId} size={width} className="block" />}</Tip>)}
    </span>
  );
}

/** A game among few: both line-ups with the kills between them; the winner lit, the loser greyed. */
function GameLine({ g, m, team, height, width }: { g: WorldGame; m: SeasonMatch; team: Team; height: number; width: number }) {
  const season = useSeason();
  const x = season.hasStats ? season.model.games.find((y) => y.id === g.id) : undefined;
  const [us, them] = killsOf(g, team.id);
  const won = wonBy(g, team.id);
  const other = g.radiant === team.id ? g.dire : g.radiant;
  const hero = Math.floor(Math.min(64, (height - 6) * (16 / 9), (width - 158) / 10 - 3));
  const color = (w: boolean) => (w ? 'var(--mark)' : 'var(--ink-muted)');
  return (
    <span className="relative flex items-center" style={{ height }}>
      <span className="w-[3px] self-stretch my-[3px] mr-2.5 shrink-0" style={{ background: won ? 'var(--mark)' : 'var(--line-strong)' }} />
      <PlaceLink to={m.place} tabIndex={-1} aria-label={t('match.game', { n: g.number })} className="v9-row-over flex-1 min-w-0 flex items-center justify-between">
        <Lineup game={x} teamId={team.id} dim={!won} width={hero} height={height - 6} />
        <span className="grid grid-cols-[1fr_auto_1fr] gap-x-1 w-[62px] shrink-0 text-[15px] font-logik-extended-bold tabular-nums">
          <span className="text-right" style={{ color: color(won) }}>{us}</span><span style={{ color: 'var(--ink-muted)' }}>–</span><span style={{ color: color(!won) }}>{them}</span>
        </span>
        <Lineup game={x} teamId={other} dim={won} width={hero} height={height - 6} />
      </PlaceLink>
      <span className="w-[56px] shrink-0 text-right text-[12.5px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{minutes(g)}</span>
    </span>
  );
}

type Shape = { kind: 'lines'; head: number; line: number } | { kind: 'row'; row: number };

function SeriesRow({ m, team, shape, width }: { m: SeasonMatch; team: Team; shape: Shape; width: number }) {
  const season = useSeason();
  const opp = season.opponent(m, team.id);
  const name = opp?.name ?? t('common.tbd');
  const w = m.at === null ? null : words(m.at, season.zone);
  const done = m.status === 'done';
  const score = m.scoreA === null ? null : m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`;
  const sub = [w ? (done ? w.date : `${w.weekday} ${w.date}, ${w.time}`) : done ? null : t('schedule.toBeSet'), done ? null : t('common.bo', { n: m.bestOf }), roundText(season, m), m.forfeit && !m.games.length ? t('common.walkover') : null].filter(Boolean).join(' · ');
  const lines = shape.kind === 'lines';
  const height = lines ? shape.head : shape.row;
  const narrow = width < 480;
  const crest = Math.round(Math.max(28, Math.min(52, (narrow && !lines ? 64 : height) * 0.58)));
  const cells = !lines && m.games.length > 0 && <span className={cn('flex shrink-0', narrow ? 'gap-1.5 pl-[3px]' : 'gap-1')}>{m.games.map((g) => <GameCell key={g.id} g={g} m={m} team={team} opp={name} wide={width >= 560} />)}</span>;
  return (
    <li className="v9-row flex-col !items-stretch !gap-0" style={{ minHeight: lines ? undefined : height }}>
      <PlaceLink to={m.place} className="v9-row-link-all" aria-label={t('teamPage.toMatch', { team: name })} />
      <span className="flex items-center gap-3.5 flex-1" style={{ minHeight: lines ? shape.head : narrow ? 56 : undefined }}>
        <Crest team={opp} size={crest} />
        <span className="flex-1 min-w-0">
          <Opponent team={opp} name={name} max={height >= 76 ? 18 : height >= 62 ? 16.5 : 15} lines={narrow ? 1 : 2} />
          {sub && <span className="block text-[12.5px] tabular-nums leading-tight mt-0.5" style={{ color: 'var(--ink-muted)' }}>{sub}</span>}
        </span>
        {!narrow && cells}
        {score && <span className="font-logik-extended-bold tabular-nums text-right shrink-0" style={{ fontSize: height >= 62 ? 24 : 20, minWidth: 50, color: resultColor(season.resultFor(m, team.id)) ?? 'var(--ink)' }}>{score}</span>}
      </span>
      {narrow && cells && <span className="block pb-2.5" style={{ paddingLeft: crest + 14 }}>{cells}</span>}
      {lines && m.games.length > 0 && <span className="block pb-2.5">{m.games.map((g) => <GameLine key={g.id} g={g} m={m} team={team} height={shape.line} width={width} />)}</span>}
    </li>
  );
}

/** The least a row needs; in a narrow column a series' games go on a line of their own. */
const ROW = 56;
const ROW_NARROW = 100;
/** How much each series shows: every game as a line when all of them fit, else one row each, and how many rows a page holds. */
export function shapeOf(rest: SeasonMatch[], room: number | null, width = 520): { shape: Shape; per: number } {
  const n = Math.max(1, rest.length);
  const games = rest.reduce((s, m) => s + m.games.length, 0);
  if (room === null) return rest.length <= 3 ? { shape: { kind: 'lines', head: 60, line: 30 }, per: n } : { shape: { kind: 'row', row: 64 }, per: 6 };
  const loose = n * 11; // the padding and the hairline under each series
  const small = n * 50 + games * 32 + loose;
  if (games && small <= room) {
    const k = Math.min(n === 1 ? 2.3 : 1.95, (room - loose) / (small - loose));
    return { shape: { kind: 'lines', head: Math.min(84, Math.floor(50 * k)), line: Math.floor(32 * k) }, per: n };
  }
  const per = Math.max(3, Math.floor(room / (width < 480 ? ROW_NARROW : ROW)));
  return { shape: { kind: 'row', row: Math.min(96, Math.floor(room / Math.min(per, n)) - 1) }, per };
}

/** `room`: how tall the list may be; without it the list is as tall as it needs. `width`: the column's. */
export function TeamMatches({ team, room = null, width = 520 }: { team: Team; room?: number | null; width?: number }) {
  const season = useSeason();
  const all = useMemo(() => teamMatchList(season, team.id), [season, team.id]);
  const next = season.nextOf(team.id);
  const rest = next ? all.filter((m) => m.id !== next.id) : all;
  // Between rounds the opponent is not known yet, though the team still plays.
  const waiting = !next && season.drawn && season.phase !== 'over' && !standingOf(season, team)?.out && (season.has.swiss || season.phase === 'bracket' || !season.stageOver);
  const top = next ? (room === null ? 100 : Math.max(96, Math.min(124, Math.round(room * 0.19)))) : waiting ? 60 : 0;
  const { shape, per } = shapeOf(rest, room === null ? null : room - top - (top ? 6 : 0), width);
  const [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [team.id]);
  const pages = Math.max(1, Math.ceil(rest.length / per));
  const pg = Math.min(page, pages - 1);
  const shown = rest.slice(pg * per, pg * per + per);
  return (
    <section className="min-w-0">
      <Label color="var(--team)" right={pages > 1 ? <Turn page={pg} pages={pages} from={pg * per + 1} to={pg * per + shown.length} all={rest.length} onChange={setPage} /> : undefined}>{t('team.matches')}</Label>
      {!all.length && !waiting && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('team.noMatches')}</p>}
      <ul className="-mt-2">
        {next && <NextRow m={next} team={team} height={top} width={width} />}
        {waiting && <li className="v9-row" style={{ minHeight: top, color: 'var(--ink-muted)' }}><span className="text-[14px]">{t('teamPage.nextUnknown')}</span></li>}
        {shown.map((m) => <SeriesRow key={m.id} m={m} team={team} shape={shape} width={width} />)}
      </ul>
    </section>
  );
}
