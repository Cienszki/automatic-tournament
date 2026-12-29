'use client';

// A player (Drużyny): who they are and their accounts, the numbers, the heroes, and every game.

import { ExternalLink } from 'lucide-react';
import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import type { Perf } from '@/features/stats/domain/derive';
import { useSeason } from '../context';
import { accountLinks, mmrOf, smurfsOf } from '../fixtures/teams';
import { useVariant } from '../picker';
import type { Player } from '../season/world';
import { t } from '../text';
import { FitText, Label, PlayerAvatar, useBox } from './basics';
import { HistoryChart, HistorySeries, HistoryTable } from './playerHistory';
import { RoleIcon } from './teamParts';
import { pct, playerScorePlace, scoreOf, statsPlayer } from './teamNumbers';
import { HeroRow, heroWidth } from './teamStyle';
import { Tip, TipText } from './tip';

function Links({ id, name, className, small }: { id: string; name: string; className?: string; small?: boolean }) {
  const account = accountLinks(id);
  if (!account) return null;
  return (
    <span className={cn('flex flex-wrap', small ? 'gap-x-3' : 'gap-x-4', className)}>
      {account.links.map(([k, href]) => (
        <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${k}: ${name}`} className={cn('inline-flex items-center gap-1 max-lg:py-2.5 font-semibold hover:underline underline-offset-4', small ? 'py-1 text-[12.5px]' : 'py-1.5 text-[13px]')}>{k}<ExternalLink className="w-3 h-3 opacity-60" aria-hidden /></a>
      ))}
    </span>
  );
}

/** The histories to choose from (playerHistory.tsx). */
const HISTORIES = ['Serie', 'Tabela', 'Wykres'] as const;

/**
 * `room`: how tall the panel may be, less its heading; without it the parts stand one under another.
 * `tools`: the panel's own buttons (the neighbours, the ×), beside the name. Every part has its place
 * whatever the player has, so going from player to player moves nothing; only the content fades in.
 */
export function PlayerPanel({ player, heading = true, room = null, width: given, tools }: { player: Player; heading?: boolean; room?: number | null; width?: number; tools?: React.ReactNode }) {
  const season = useSeason();
  const version = useVariant('history', 'Historia gracza', HISTORIES);
  const x = statsPlayer(season, player.id);
  const perfs: Perf[] = useMemo(() => [...(x?.perfs ?? [])].sort((a, b) => b.game.start - a.game.start), [x]);
  const n = perfs.length;
  const avg = (f: (p: Perf) => number) => (n ? perfs.reduce((s, p) => s + f(p), 0) / n : 0).toFixed(1);
  const score = scoreOf(season, player.id);
  const place = playerScorePlace(season, player);
  const mmr = mmrOf(season.world, player);
  const smurfs = smurfsOf(player);
  const wide = room !== null;
  // On its own (a phone's drawer) the panel measures itself.
  const [ref, box] = useBox<HTMLDivElement>();
  const width = given ?? (box.w || 343);
  const HEAD = 104;
  const left = wide ? Math.round(Math.max(300, Math.min(470, width * 0.35))) : width;
  const right = wide ? width - left - 44 : width;
  const body = wide ? room + 28 - HEAD - 26 : null;
  const note = (games: number, wins: number) => t('teamPage.heroTip', { n: games, wr: pct(wins / Math.max(1, games)) });
  const strips = [
    { title: t('player.heroes'), items: (x?.heroes ?? []).filter((h) => h.heroId > 0).map((h) => ({ heroId: h.heroId, n: h.games, note: note(h.games, h.wins) })) },
    { title: t('player.recent'), items: player.recentHeroes.map(([heroId, games, wins]) => ({ heroId, n: games, note: note(games, wins) })) },
    { title: t('player.overall'), items: player.allHeroes.map(([heroId, games, wins]) => ({ heroId, n: games, note: note(games, wins) })) },
  ].filter((s) => s.items.length);
  const hero = heroWidth(left, body === null ? null : body - 3 * 42 - (smurfs.length ? 34 + smurfs.length * 30 : 0), 3);
  const numbers = n > 0 && [
    { k: t('team.games'), v: `${x!.wins}–${x!.losses}`, tip: null },
    { k: 'K/D/A', v: `${avg((p) => p.kills)}/${avg((p) => p.deaths)}/${avg((p) => p.assists)}`, tip: null },
    { k: t('player.score'), v: score === null ? '–' : score.toFixed(1), tip: <TipText>{t('player.scoreTip')}{place && player.role ? ` ${t('player.scorePlace', { n: place.n, all: place.of, role: player.role })}` : ''}</TipText> },
  ];
  const facts = numbers && (
    <div className="flex items-end gap-x-5 shrink-0">
      {numbers.map((f, i) => (
        <React.Fragment key={f.k}>
          {i > 0 && <span aria-hidden className="w-px self-stretch" style={{ background: 'var(--line)' }} />}
          <Tip tip={f.tip} className="block">
            <span className={cn('block font-logik-extended-bold tabular-nums whitespace-nowrap leading-none', wide ? 'text-[24px]' : 'text-[19px]')} style={{ color: 'var(--ink)' }}>{f.v}</span>
            <span className="block text-[12px] mt-1.5" style={{ color: 'var(--ink-muted)' }}><span className={f.tip ? 'v9-tip-word' : undefined}>{f.k}</span></span>
          </Tip>
        </React.Fragment>
      ))}
    </div>
  );
  const History = version === 2 ? HistoryTable : version === 3 ? HistoryChart : HistorySeries;
  const name = <FitText text={player.name} max={wide ? 34 : 28} min={15} lines={wide ? 1 : 2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />;
  return (
    <div ref={ref} className="min-w-0">
      <div className="flex items-center gap-5" style={{ height: wide ? HEAD : undefined, marginBottom: wide ? 26 : 20 }}>
        <div key={player.id} className="v9-fadein flex-1 min-w-0 flex items-center gap-5">
          <PlayerAvatar player={player} size={wide ? HEAD - 6 : 84} ring="var(--team)" />
          <div className="min-w-0 flex-1">
            {heading ? <h1 data-screen-title tabIndex={-1}>{name}</h1> : name}
            <p className="flex flex-wrap items-center gap-x-2 text-[14px] mt-1" style={{ color: 'var(--ink-muted)' }}><RoleIcon role={player.role} plain />{[player.role, mmr ? t('common.mmr', { n: mmr }) : null, player.substitute ? t('team.substitute') : null].filter(Boolean).join(' · ')}</p>
            <Links id={player.id} name={player.name} className="mt-0.5" />
          </div>
          {wide && facts}
        </div>
        {tools && <span className="self-start shrink-0">{tools}</span>}
      </div>
      {!wide && facts && <div className="mb-7">{facts}</div>}
      <div key={player.id} className={cn('v9-fadein', wide ? 'flex gap-11' : 'grid gap-7')}>
        <div className={cn('min-w-0 flex flex-col gap-4', !wide && 'order-2')} style={{ width: left }}>
          {strips.map((s) => <HeroRow key={s.title} {...s} width={hero} />)}
          {smurfs.length > 0 && (
            <div>
              <p className="text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{t('player.smurfs')}</p>
              <ul>{smurfs.map((id) => <li key={id} className="flex flex-wrap items-center gap-x-4"><span className="w-[84px] tabular-nums text-[13px] font-bold" style={{ color: 'var(--ink)' }}>{id}</span><Links id={id} name={id} small /></li>)}</ul>
            </div>
          )}
        </div>
        <div className="min-w-0" style={{ width: right }}>
          <Label color="var(--team)">{t('player.history')}</Label>
          {n ? <History perfs={perfs} width={right} height={body === null ? null : body - 34} /> : <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('player.noGames')}</p>}
        </div>
      </div>
    </div>
  );
}
