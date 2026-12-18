'use client';

// Drużyny's team selector on a computer, "Pasy" (WP-76, the owner's choice in WP-79): the band is the
// selector, one diagonal stripe per team in its colour, fitting 1 to 32 teams; the chosen stripe
// widens into the team's panel. Next match and last series move below it, then the team's columns.

import React from 'react';
import { useLogoColor } from '@/components/teams-section/fit';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, Form, TeamCrest } from '../../_shared/pieces/basics';
import { statsTeam, TeamColor, wrColor } from '../../_shared/pieces/team';
import { TeamColumns } from '../../_shared/screens/TeamScreens';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { usePickerTeams } from './Selectors';
import './selectors.css';

const PALETTE = ['#d64545', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#00a8a8', '#e2b93b', '#eb5ea8', '#56ccf2', '#6fcf97', '#bb6bd9', '#f25f5c'];

/** The team's colour read from its crest, else one from the palette by its place in the list. */
function useStripeColor(team: Team, i: number): string {
  return useLogoColor(team.logoUrl ?? undefined) ?? PALETTE[i % PALETTE.length];
}

/** The key of the chosen team's entry (with `&fill`, only its first copy is chosen). */
function chosenKey(teams: { team: Team; key: string }[], id: string): string | undefined {
  return teams.find((x) => x.team.id === id)?.key;
}

const SKEW = 16;
const BAND_H = 300;

function Big({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <span className="flex flex-col pr-4 mr-4 border-r last:border-r-0 last:mr-0 border-white/20">
      <span className="font-logik-extended-bold tabular-nums leading-none text-[26px] whitespace-nowrap" style={{ color }}>{v}</span>
      <span className="mt-1 text-[12px] text-white/70">{k}</span>
    </span>
  );
}

/** The chosen stripe's panel: crest, name, record; drawn upright inside the slanted stripe. */
function StripePanel({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const played = rec.w + rec.d + rec.l > 0;
  const kicker = [team.tag && `[${team.tag}]`, season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? shared('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean).join('  ');
  return (
    <span className="v9-pasy-wide">
      <TeamCrest team={team} size={140} className="shrink-0 drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]" />
      <span className="min-w-0 flex-1 block">
        {kicker && <span className="block text-[13px] whitespace-pre-wrap text-white/80">{kicker}</span>}
        <h1 data-screen-title tabIndex={-1} className="mt-1 outline-none"><FitText text={team.name} max={56} min={22} lines={2} className="font-logik-extended-bold uppercase" /></h1>
        {team.motto && <span className="block text-sm text-white/75 italic mt-1 line-clamp-1">„{team.motto}”</span>}
        <span className="flex flex-wrap gap-y-3 mt-3">
          {played && <Big k={shared('team.series')} v={rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`} />}
          {x && x.games.length > 0 && <><Big k={shared('team.games')} v={`${x.wins}–${x.losses}`} /><Big k={shared('team.won')} v={`${Math.round(x.wr * 100)}%`} color={wrColor(x.wr)} /></>}
          {team.totalMmr > 0 && <Big k={shared('team.mmr')} v={team.totalMmr.toLocaleString('pl-PL')} />}
        </span>
        {row && row.form.length > 0 && <span className="block mt-3"><Form results={row.form} /></span>}
      </span>
    </span>
  );
}

function Stripe({ team, i, on, grow, thin }: { team: Team; i: number; on: boolean; grow: number; thin: boolean }) {
  const color = useStripeColor(team, i);
  return (
    <PlaceLink to={team.place} aria-current={on ? 'page' : undefined} aria-label={team.name} title={team.name} className="v9-pasy-stripe"
      style={{ flexGrow: grow, ['--c' as string]: color }}>
      <span aria-hidden className="v9-pasy-name" style={thin ? { fontSize: 11.5 } : undefined}>{thin ? team.tag || team.name : team.name}</span>
      <span aria-hidden className="v9-pasy-crest"><TeamCrest team={team} size={thin ? 22 : 34} /></span>
      {on && <StripePanel team={team} />}
    </PlaceLink>
  );
}

function Stripes({ team }: { team: Team }) {
  const teams = usePickerTeams();
  const n = teams.length;
  const on = chosenKey(teams, team.id);
  // The chosen stripe takes about half the band; the others share the rest.
  const grow = Math.max(1, 1.1 * (n - 1));
  const pad = Math.ceil(Math.tan((SKEW * Math.PI) / 180) * BAND_H / 2) + 2;
  return (
    <section aria-label="Drużyny" className="v9-pasy" style={{ height: BAND_H }}>
      <div className="v9-pasy-row" style={{ marginInline: -pad }}>
        {teams.map(({ team: x, key }, i) => <Stripe key={key} team={x} i={i} on={key === on} grow={key === on ? grow : 1} thin={n > 16} />)}
      </div>
    </section>
  );
}

function SmallMatch({ title, m, team, empty }: { title: string; m: SeasonMatch | null; team: Team; empty?: string }) {
  const season = useSeason();
  const box = 'block min-w-0 rounded-lg px-4 py-3';
  const style = { background: 'var(--wash)', boxShadow: 'inset 0 0 0 1px var(--line)' };
  if (!m) return <p className={box} style={style}><span className="block text-[12px]" style={{ color: 'var(--ink-muted)' }}>{title}</span><span className="text-[14px]">{empty}</span></p>;
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const result = season.resultFor(m, team.id);
  return (
    <PlaceLink to={m.place} className={cn(box, 'group transition-colors hover:bg-[var(--wash)]')} style={style}>
      <span className="block text-[12px]" style={{ color: m.status === 'live' ? 'var(--live)' : 'var(--ink-muted)' }}>{title}</span>
      <span className="flex items-center gap-3 mt-1.5 min-w-0">
        <TeamCrest team={opp} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold group-hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{opp?.name ?? shared('common.tbd')}</span>
          {w && <span className="block text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.weekday} {w.date}, {w.time}</span>}
        </span>
        {m.scoreA !== null && <span className="font-logik-extended-bold tabular-nums text-xl" style={{ color: result === 'W' ? 'var(--win)' : result === 'L' ? 'var(--loss)' : 'var(--ink-heading)' }}>{m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</span>}
      </span>
    </PlaceLink>
  );
}

/** Next match and last series, out of the band (which is now the selector) and into the content. */
function MatchesCard({ team }: { team: Team }) {
  const season = useSeason();
  if (!season.drawn) return null;
  const next = season.nextOf(team.id);
  const last = season.lastOf(team.id);
  return (
    <div className="site-gutter pt-5">
      <div className="grid grid-cols-2 gap-3 max-w-[760px]">
        <SmallMatch title={shared(next?.status === 'live' ? 'common.live' : 'team.next')} m={next} team={team} empty={shared('team.noNext')} />
        {last && <SmallMatch title={shared('team.last')} m={last} team={team} />}
      </div>
    </div>
  );
}

/** Drużyny on a computer: the stripes, the chosen team's matches, then its columns. */
export function TeamStripesPage({ team }: { team: Team }) {
  return (
    <>
      <Stripes team={team} />
      <TeamColor team={team}><MatchesCard team={team} /></TeamColor>
      <TeamColor team={team}>
        <div className="v9-teamcols v9-fade" key={team.id}><TeamColumns team={team} /></div>
      </TeamColor>
    </>
  );
}
