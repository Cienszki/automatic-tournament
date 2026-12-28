'use client';

// A player (Drużyny): who they are and their accounts, the numbers, the heroes, and every game.

import { ExternalLink } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import type { Perf } from '@/features/stats/domain/derive';
import { useSeason } from '../context';
import { accountLinks, mmrOf, smurfsOf } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import type { Player } from '../season/world';
import { t } from '../text';
import { FitText, HeroWide, Label, PlayerAvatar, TeamCrest } from './basics';
import { HeroStrip, Numbers, RoleIcon } from './teamParts';
import { pct, playerScorePlace, scoreOf, statsPlayer, wrColor } from './teamNumbers';
import { Turn } from './teamMatches';
import { Tip, TipText } from './tip';

function Links({ id, name, className }: { id: string; name: string; className?: string }) {
  const account = accountLinks(id);
  if (!account) return null;
  return (
    <span className={cn('flex flex-wrap gap-x-4', className)}>
      {account.links.map(([k, href]) => (
        <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${k}: ${name}`} className="inline-flex items-center gap-1 py-1.5 max-lg:py-2.5 text-[13px] font-semibold hover:underline underline-offset-4">{k}<ExternalLink className="w-3 h-3 opacity-60" aria-hidden /></a>
      ))}
    </span>
  );
}

function GameRow({ p, height, stacked }: { p: Perf; height: number; stacked: boolean }) {
  const season = useSeason();
  const m = season.match(p.game.matchId);
  const opp = p.radiant ? p.game.direTeam : p.game.radiantTeam;
  const team = season.team(opp?.id);
  return (
    <li className="v9-row" style={{ minHeight: height, opacity: 1 }}>
      {m && <PlaceLink to={m.place} className="v9-row-link-all" aria-label={t('teamPage.toMatch', { team: opp?.name ?? '?' })} />}
      <span className="w-[3px] self-stretch my-2 shrink-0" style={{ background: p.win ? 'var(--mark)' : 'var(--line-strong)' }} />
      <Tip passive className="v9-row-over shrink-0" tip={<TipText title={heroName(p.heroId)} />}><HeroWide heroId={p.heroId} width={Math.min(76, Math.round((height - 12) * 1.7))} className="block" /></Tip>
      {team ? <PlaceLink to={team.place} tabIndex={-1} aria-label={team.name} className="v9-row-over v9-row-crest shrink-0"><TeamCrest team={team} size={Math.min(34, height - 18)} /></PlaceLink> : null}
      <span className="flex-1 min-w-0"><FitText text={opp?.name ?? '?'} max={15} min={11} lines={2} className="font-semibold" style={{ color: 'var(--ink)' }} /></span>
      <span className={cn('shrink-0 flex tabular-nums', stacked ? 'flex-col items-end leading-tight' : 'items-center')}>
        <span className="font-logik-extended-bold text-[14px] whitespace-nowrap" style={{ color: p.win ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{p.kills}/{p.deaths}/{p.assists}</span>
        <span className={cn('text-right text-[12.5px]', !stacked && 'w-[80px]')} style={{ color: 'var(--ink-muted)' }}>{Math.round(p.gpm)} GPM</span>
      </span>
    </li>
  );
}

/**
 * `room`: how tall the panel may be; its games then turn by pages and its heroes grow into it.
 * `tools`: the panel's own buttons (the neighbours, the ×), beside the name.
 */
export function PlayerPanel({ player, heading = true, room = null, tools }: { player: Player; heading?: boolean; room?: number | null; tools?: React.ReactNode }) {
  const season = useSeason();
  const x = statsPlayer(season, player.id);
  const perfs: Perf[] = useMemo(() => [...(x?.perfs ?? [])].sort((a, b) => b.game.start - a.game.start), [x]);
  const n = perfs.length;
  const avg = (f: (p: Perf) => number) => (n ? perfs.reduce((s, p) => s + f(p), 0) / n : 0);
  const score = scoreOf(season, player.id);
  const place = playerScorePlace(season, player);
  const mmr = mmrOf(season.world, player);
  const smurfs = smurfsOf(player);
  const [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [player.id]);
  const per = room === null ? 10 : Math.max(4, Math.floor(room / 44));
  const pages = Math.max(1, Math.ceil(n / per));
  const pg = Math.min(page, pages - 1);
  const shown = perfs.slice(pg * per, pg * per + per);
  const row = room === null ? 46 : Math.min(68, Math.floor(room / Math.min(per, Math.max(1, n))) - 1);
  const strips = [
    { title: t('player.heroes'), items: (x?.heroes ?? []).map((h) => ({ heroId: h.heroId, n: h.games, wins: h.wins })) },
    { title: t('player.recent'), items: player.recentHeroes.map(([heroId, games, wins]) => ({ heroId, n: games, wins })) },
    { title: t('player.overall'), items: player.allHeroes.map(([heroId, games, wins]) => ({ heroId, n: games, wins })) },
  ].filter((s) => s.items.length);
  // What is over the hero strips: the face and links, the other accounts, the numbers, the gaps.
  const taken = 132 + (smurfs.length ? 26 + smurfs.length * 32 : 0) + (n ? 74 : 0);
  // Few games leave room under them: the last strip goes there, so neither column stands half empty.
  const aside = room !== null && strips.length > 1 && n * 69 + 220 < room ? strips.pop()! : null;
  const tile = room === null || !strips.length ? null : Math.max(44, Math.min(aside ? 150 : 112, (room + 30 - taken) / strips.length - 40));
  const name = <FitText text={player.name} max={32} min={15} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />;
  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div className="grid gap-5 content-start min-w-0">
        <div className="flex items-center gap-5">
          <PlayerAvatar player={player} size={104} ring="var(--team)" />
          <div className="min-w-0 flex-1">
            {heading ? <h1 data-screen-title tabIndex={-1}>{name}</h1> : name}
            <p className="flex flex-wrap items-center gap-x-2 text-[14px] mt-1" style={{ color: 'var(--ink-muted)' }}><RoleIcon role={player.role} plain />{[player.role, mmr ? t('common.mmr', { n: mmr }) : null, player.substitute ? t('team.substitute') : null].filter(Boolean).join(' · ')}</p>
            <Links id={player.id} name={player.name} className="mt-0.5" />
          </div>
        </div>
        {smurfs.length > 0 && (
          <div>
            <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>{t('player.smurfs')}</p>
            <ul>{smurfs.map((id) => <li key={id} className="flex flex-wrap items-center gap-x-5"><span className="w-[92px] tabular-nums text-[14px] font-bold" style={{ color: 'var(--ink-heading)' }}>{id}</span><Links id={id} name={id} /></li>)}</ul>
          </div>
        )}
        {x && n > 0 && <Numbers items={[
          { k: t('team.games'), v: `${x.wins}–${x.losses}` }, { k: t('team.won'), v: pct(x.wr), color: wrColor(x.wr) },
          { k: 'K/D/A', v: `${avg((p) => p.kills).toFixed(1)}/${avg((p) => p.deaths).toFixed(1)}/${avg((p) => p.assists).toFixed(1)}`, wide: true },
          { k: t('player.score'), v: score === null ? '–' : score.toFixed(1), tip: <TipText>{t('player.scoreTip')}{place && player.role ? ` ${t('player.scorePlace', { n: place.n, all: place.of, role: player.role })}` : ''}</TipText> },
        ]} />}
        {strips.map((s) => <HeroStrip key={s.title} {...s} height={tile} />)}
      </div>
      <div className="min-w-0">
        <Label color="var(--team)" className={tools ? '[&>div:first-child]:!items-center' : undefined} right={<span className="flex items-center gap-3">
          <Turn page={pg} pages={pages} from={pg * per + 1} to={pg * per + shown.length} all={n} onChange={setPage} />{tools}</span>}>{t('player.history')}</Label>
        {!n && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('player.noGames')}</p>}
        <ul className="-mt-2">{shown.map((p) => <GameRow key={p.game.id} p={p} height={row} stacked={room === null} />)}</ul>
        {aside && <div className="mt-7"><HeroStrip {...aside} height={tile} /></div>}
      </div>
    </div>
  );
}
