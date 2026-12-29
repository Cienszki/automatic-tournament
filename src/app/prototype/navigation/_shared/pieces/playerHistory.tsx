'use client';

// A player's games of the season, three ways: by series, as a table to sort, and as a chart of the
// points. A game leads to its match. Won or lost shows three times: the letter, the light, the greyed hero.

import { ArrowDown } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import type { Perf } from '@/features/stats/domain/derive';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { SeasonMatch } from '../season/season';
import { words } from '../season/time';
import type { Team } from '../season/world';
import { t } from '../text';
import { FitText, HeroIcon, HeroWide, TeamCrest } from './basics';
import { roundText } from './teamMatches';
import { resultColor } from './teamNumbers';
import { Tip, TipText } from './tip';

interface Game { p: Perf; m: SeasonMatch | null; opp: Team | null; name: string; date: string; round: string }
interface Props { /** Newest first. */ perfs: Perf[]; width: number; /** How tall it may be; null on a phone. */ height: number | null }

function useGames(perfs: Perf[]): Game[] {
  const season = useSeason();
  return useMemo(() => perfs.map((p) => {
    const m = season.match(p.game.matchId) ?? null;
    const x = p.radiant ? p.game.direTeam : p.game.radiantTeam;
    return { p, m, opp: season.team(x?.id), name: x?.name ?? '?', date: words(p.game.start * 1000, season.zone).date, round: m ? roundText(season, m) : '' };
  }), [perfs, season]);
}

const kda = (p: Perf) => `${p.kills}/${p.deaths}/${p.assists}`;
const points = (p: Perf) => (Number.isFinite(p.score) ? p.score.toFixed(1) : '–');
const Letter = ({ won, className }: { won: boolean; className?: string }) => <span className={cn('v9-wl', className)} data-won={won ? '' : undefined}><span aria-hidden>{t(won ? 'player.wonShort' : 'player.lostShort')}</span><span className="sr-only">{t(won ? 'player.won' : 'player.lost')}</span></span>;
const Hero = ({ id, width }: { id: number; width: number }) => <Tip passive tip={<TipText title={heroName(id)} />} className="block shrink-0"><HeroWide heroId={id} width={width} className="block" /></Tip>;
const Go = ({ g, className, style, children, onPoint }: { g: Game; className?: string; style?: React.CSSProperties; children: React.ReactNode; onPoint?: () => void }) => {
  const cls = cn('v9-hist', !g.p.win && 'v9-hist-lost', className);
  return g.m ? <PlaceLink to={g.m.place} className={cls} style={style} onPointerEnter={onPoint} onFocus={onPoint} aria-label={`${heroName(g.p.heroId)}, ${t('teamPage.toMatch', { team: g.name })}`}>{children}</PlaceLink> : <span className={cls} style={style} onPointerEnter={onPoint}>{children}</span>;
};

// -- Serie: the opponent once, then the games side by side --------------------------------------------

export function HistorySeries({ perfs, width, height }: Props) {
  const season = useSeason();
  const games = useGames(perfs);
  const series = useMemo(() => {
    const by = new Map<string, Game[]>();
    for (const g of games) by.set(g.p.game.matchId, [...(by.get(g.p.game.matchId) ?? []), g]);
    return [...by.values()].map((list) => [...list].reverse()); // the games of a series in the order they were played
  }, [games]);
  const row = height === null ? null : Math.max(40, Math.min(92, Math.floor(height / series.length) - 1));
  const most = Math.max(2, ...series.map((s) => s.length));
  const head = height === null ? width : 258;
  const tile = Math.floor(((height === null ? width : width - head) - (most - 1) * 8) / most);
  const hero = height === null ? tile : Math.min(row! >= 60 ? 82 : 66, Math.floor((row! - 10) * (16 / 9)), Math.floor(tile * 0.46));
  return (
    <ul className="-mt-2">
      {series.map((list) => {
        const { m, opp, name, date, round } = list[0];
        const own = list[0].p.tid;
        const score = m && m.scoreA !== null ? (m.a === own ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`) : '';
        return (
          <li key={list[0].p.game.matchId} className={height === null ? 'py-3' : 'flex items-center'} style={{ height: row === null ? undefined : row + 1, borderBottom: '1px solid var(--line)' }}>
            <span className={cn('flex items-center gap-3 shrink-0', height === null ? 'mb-2' : 'pr-4')} style={{ width: head }}>
              <TeamCrest team={opp} size={Math.min(38, (row ?? 50) - 10)} />
              <span className="flex-1 min-w-0">
                <FitText text={name} max={16} min={11} className="font-bold" style={{ color: 'var(--ink)' }} />
                <span className="block text-[12.5px] leading-tight tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{[date, round].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="font-logik-extended-bold tabular-nums text-[18px]" style={{ color: resultColor(m ? season.resultFor(m, own) : null) ?? 'var(--ink)' }}>{score}</span>
            </span>
            <span className="flex gap-2">
              {list.map((g) => (
                <Go key={g.p.game.id} g={g} className={height === null ? 'block' : 'flex items-center gap-2.5'} style={{ width: tile, height: row ?? undefined }}>
                  <span className="relative block shrink-0"><Hero id={g.p.heroId} width={hero} /><Letter won={g.p.win} className="absolute left-0 bottom-0" /></span>
                  <span className={cn('block tabular-nums whitespace-nowrap leading-tight', height === null && 'pt-1.5')}>
                    <span className="block font-logik-extended-bold text-[13.5px]" style={{ color: g.p.win ? 'var(--ink)' : 'var(--ink-muted)' }}>{kda(g.p)}</span>
                    <span className="block text-[12px]" style={{ color: 'var(--ink-muted)' }}><b style={{ color: g.p.win ? 'var(--ink)' : undefined }}>{points(g.p)} pkt</b></span>
                    {(row ?? 99) >= 54 && <span className="block text-[12px]" style={{ color: 'var(--ink-muted)' }}>{Math.round(g.p.gpm)} GPM</span>}
                  </span>
                </Go>
              ))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// -- Tabela: every game in a line, sorted by any column -------------------------------------------------

type Sort = 'date' | 'kda' | 'gpm' | 'score';
const VALUE: Record<Sort, (p: Perf) => number> = { date: (p) => p.game.start, kda: (p) => (p.kills + p.assists) / Math.max(1, p.deaths), gpm: (p) => p.gpm, score: (p) => (Number.isFinite(p.score) ? p.score : -99) };

export function HistoryTable({ perfs, width, height }: Props) {
  const games = useGames(perfs);
  const [by, setBy] = useState<Sort>('date');
  const list = useMemo(() => [...games].sort((a, b) => VALUE[by](b.p) - VALUE[by](a.p) || b.p.game.start - a.p.game.start), [games, by]);
  const phone = height === null;
  const row = phone ? 46 : Math.max(22, Math.min(44, Math.floor((height - 28) / list.length) - 1));
  const top = Math.max(1, ...perfs.map((p) => (Number.isFinite(p.score) ? p.score : 0)));
  const best = Math.max(...perfs.map((p) => p.score).filter(Number.isFinite));
  const cols = phone ? '18px 52px minmax(0,1fr) 62px 40px' : `18px ${width >= 640 ? 'minmax(0,1fr)' : '56px'} minmax(0,1fr) 54px 84px 56px 132px`;
  const Head = ({ id, children, className }: { id: Sort; children: React.ReactNode; className?: string }) => (
    <button type="button" onClick={() => setBy(id)} aria-pressed={by === id} className={cn('inline-flex items-center justify-end gap-0.5 hover:underline underline-offset-4', className)} style={{ color: by === id ? 'var(--ink)' : undefined, fontWeight: by === id ? 700 : 400 }}>{by === id && <ArrowDown className="w-3 h-3" aria-hidden />}{children}</button>
  );
  const heroW = Math.min(52, Math.floor((row - 4) * (16 / 9)));
  return (
    <div className="-mt-1">
      <div className="grid items-center gap-x-3 h-7 text-[12px]" style={{ gridTemplateColumns: cols, color: 'var(--ink-muted)', borderBottom: '1px solid var(--line)' }}>
        <span /><span>{t('player.hero')}</span><span>{phone ? '' : t('player.rival')}</span>
        {!phone && <Head id="date">{t('player.date')}</Head>}<Head id="kda">K/D/A</Head>{!phone && <Head id="gpm">GPM</Head>}
        <Head id="score" className={phone ? undefined : '!justify-start'}>{phone ? 'Pkt' : t('player.score')}</Head>
      </div>
      <ul>
        {list.map((g) => {
          const won = g.p.win;
          return (
            <li key={g.p.game.id} style={{ borderBottom: '1px solid var(--line)' }}>
              <Go g={g} className="grid items-center gap-x-3 text-[13.5px] tabular-nums" style={{ gridTemplateColumns: cols, height: row, color: won ? 'var(--ink)' : 'var(--ink-muted)' }}>
                <Letter won={won} />
                <span className="flex items-center gap-2.5 min-w-0"><Hero id={g.p.heroId} width={phone ? 52 : heroW} />{!phone && width >= 640 && <span className="truncate" style={{ color: won ? 'var(--ink)' : undefined }}>{heroName(g.p.heroId)}</span>}</span>
                <span className="flex items-center gap-2.5 min-w-0"><TeamCrest team={g.opp} size={Math.min(26, row - 4)} /><span className="min-w-0 flex-1"><FitText text={g.name} max={13.5} min={10.5} className="font-semibold" />{phone && <span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{g.date} · {Math.round(g.p.gpm)} GPM</span>}</span></span>
                {!phone && <span className="text-right">{g.date}</span>}
                <span className="text-right font-bold whitespace-nowrap" style={{ color: won ? 'var(--ink)' : undefined }}>{kda(g.p)}</span>
                {!phone && <span className="text-right">{Math.round(g.p.gpm)}</span>}
                {phone ? <b className="text-right">{points(g.p)}</b> : (
                  <span className="flex items-center gap-2"><b className="w-9 text-right" style={{ color: g.p.score === best ? 'var(--mark)' : won ? 'var(--ink)' : undefined }}>{points(g.p)}</b>
                    <span aria-hidden className="block h-[7px]" style={{ width: Math.max(2, (Math.max(0, g.p.score) / top) * 78), background: won ? 'var(--team)' : 'color-mix(in srgb, var(--ink) 26%, transparent)', transform: 'skewX(-16deg)' }} /></span>
                )}
              </Go>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// -- Wykres: the season from left to right, each game as high as its points ------------------------------

export function HistoryChart({ perfs, width, height }: Props) {
  const games = useGames(perfs);
  const list = useMemo(() => [...games].reverse(), [games]);
  const scores = perfs.map((p) => p.score).filter(Number.isFinite);
  const best = list.find((g) => g.p.score === Math.max(...scores)) ?? list[0];
  const [at, setAt] = useState<Game | null>(null);
  const g = at && list.includes(at) ? at : best;
  const phone = height === null;
  const DETAIL = phone ? 104 : 74, FOOT = 46;
  const H = (height ?? 420) - DETAIL - FOOT;
  const left = 30;
  const step = Math.min(72, (width - left) / list.length);
  const icon = Math.round(Math.max(14, Math.min(46, step - 4)));
  const hi = Math.max(...scores), lo = Math.min(0, ...scores);
  const y = (v: number) => icon / 2 + 4 + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - icon - 8);
  const mean = scores.reduce((s, x) => s + x, 0) / Math.max(1, scores.length);
  const x = (i: number) => left + step * (i + 0.5);
  // Each series under the axis: its opponent's crest and date, under its games.
  const series = list.reduce<{ from: number; to: number; g: Game }[]>((out, z, i) => { const l = out.at(-1); if (l && l.g.p.game.matchId === z.p.game.matchId) l.to = i; else out.push({ from: i, to: i, g: z }); return out; }, []);
  const ticks = [...new Set([Math.ceil(lo / 5) * 5, 0, 5, 10, 15, 20, 25, 30])].filter((v) => v >= lo && v <= hi);
  return (
    <div className="-mt-1">
      <Go g={g} className="flex items-center gap-4 px-2" style={{ height: DETAIL - 10, borderBottom: '1px solid var(--line)' }}>
        <span className="relative block shrink-0"><Hero id={g.p.heroId} width={phone ? 84 : 98} /><Letter won={g.p.win} className="absolute left-0 bottom-0" /></span>
        <span className="flex-1 min-w-0">
          <FitText text={g.name} max={17} min={11} className="font-bold" style={{ color: 'var(--ink)' }} />
          <span className="block text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{[g.date, g.round].filter(Boolean).join(' · ')}</span>
          {phone && <span className="block text-[13px] tabular-nums" style={{ color: 'var(--ink)' }}><b>{kda(g.p)}</b> · {Math.round(g.p.gpm)} GPM</span>}
        </span>
        {!phone && [[kda(g.p), 'K/D/A'], [String(Math.round(g.p.gpm)), 'GPM']].map(([v, k]) => <span key={k} className="shrink-0 text-right"><span className="block font-logik-extended-bold text-[18px] leading-none tabular-nums" style={{ color: 'var(--ink)' }}>{v}</span><span className="block text-[12px] mt-1" style={{ color: 'var(--ink-muted)' }}>{k}</span></span>)}
        <span className="shrink-0 text-right"><span className="block font-logik-extended-bold text-[26px] leading-none tabular-nums" style={{ color: 'var(--ink)' }}>{points(g.p)}</span><span className="block text-[12px] mt-1" style={{ color: 'var(--ink-muted)' }}>{t('player.score')}</span></span>
      </Go>
      <div className="relative" style={{ height: H + FOOT, marginTop: 10 }}>
        {ticks.map((v) => <span key={v} aria-hidden className="absolute right-0" style={{ left: left - 6, top: y(v), height: 1, background: v === 0 ? 'var(--line-strong)' : 'var(--line)' }}><span className="absolute right-full pr-1.5 -translate-y-1/2 text-[11.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{v}</span></span>)}
        <span aria-hidden className="absolute right-0" style={{ left: left - 6, top: y(mean), borderTop: '1px dashed var(--team)' }}><span className="absolute right-0 bottom-0.5 px-1 text-[11.5px]" style={{ color: 'var(--ink)', background: 'color-mix(in srgb, var(--surface) 75%, transparent)' }}>{t('player.average', { n: mean.toFixed(1) })}</span></span>
        {list.map((z, i) => {
          const top = y(Number.isFinite(z.p.score) ? z.p.score : 0);
          const zero = y(0);
          const on = z === g;
          return (
            <Go key={z.p.game.id} g={z} onPoint={() => setAt(z)} className="absolute top-0" style={{ left: x(i) - step / 2, width: step, height: H }}>
              <span aria-hidden className="absolute left-1/2 -ml-px w-[2px]" style={{ top: Math.min(top, zero), height: Math.abs(zero - top), background: z.p.win ? 'var(--team)' : 'color-mix(in srgb, var(--ink) 30%, transparent)' }} />
              <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 block" style={{ top, width: icon, boxShadow: on ? '0 0 0 3px var(--ink)' : z.p.win ? '0 0 0 2px var(--mark)' : undefined }}>
                <span className="block bg-[#101014]"><HeroIcon heroId={z.p.heroId} size={icon} className="block" /></span>
                {icon >= 26 && <Letter won={z.p.win} className="absolute -left-1 -bottom-1 scale-[.8]" />}
              </span>
            </Go>
          );
        })}
        {series.map((s) => (
          <span key={s.g.p.game.matchId} className="absolute flex flex-col items-center gap-1 text-[11px] tabular-nums" style={{ left: x(s.from) - step / 2 + 2, width: step * (s.to - s.from + 1) - 4, top: H + 6, paddingTop: 5, borderTop: '2px solid var(--line-strong)', color: 'var(--ink-muted)' }}>
            <TeamCrest team={s.g.opp} size={Math.min(20, step * (s.to - s.from + 1) - 4)} />{step * (s.to - s.from + 1) > 30 && <span className="leading-none">{s.g.date}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
