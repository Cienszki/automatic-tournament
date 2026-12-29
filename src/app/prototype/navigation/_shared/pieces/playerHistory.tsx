'use client';

// A player's games of the season as a chart of the points (owner's choice, 2026-12-30). A game leads to its match. Won or lost shows three times: the letter, the light, the greyed hero.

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
