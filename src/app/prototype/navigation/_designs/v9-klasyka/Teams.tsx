'use client';

// Drużyny: the index of every team, a team's page (its band, then Skład, Mecze and Styl gry as tabs
// kept in the address) and a player as a panel over the right of the team's page.

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { Empty, FitText, Form, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { PlayerPanel, RosterList, TeamBand, TeamColor, TeamMatches, TeamStyle } from '../../_shared/pieces/team';
import type { Place } from '../../_shared/places';
import { neighbours } from '../../_shared/season/resolve';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { NotFoundScreen } from '../../_shared/screens/NotFoundScreen';
import { arrivedInTransition } from './motion';

// -- The index -------------------------------------------------------------------------------------

function Tile({ team }: { team: Team }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const mine = useMyTeam()?.id === team.id;
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const rec = season.recordOfTeam(team.id);
  const played = rec.w + rec.d + rec.l > 0;
  return (
    <li className="min-w-0">
      <PlaceLink to={team.place} data-v9-crest="" className="v9-tile group flex items-center gap-4 h-full px-3 py-3.5 transition-colors hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none"
        style={{ borderBottom: '1px solid var(--line)', boxShadow: mine ? 'inset 2px 0 0 var(--accent)' : undefined }}>
        <TeamCrest team={team} size={52} className="transition-transform duration-200 group-hover:scale-[1.04]" />
        <span className="min-w-0 flex-1">
          <FitText text={team.name} max={16} min={12} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: 'var(--ink-title)' }} />
          <span className="flex items-center gap-3 mt-1.5 text-[12.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {row && row.played > 0 && <span>{t('team.place', { n: row.place })}</span>}
            {played && <span>{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : t('team.record', { w: rec.w, l: rec.l })}</span>}
            {!played && team.totalMmr > 0 && <span>{shared('common.mmr', { n: team.totalMmr.toLocaleString('pl-PL') })}</span>}
            {row && row.form.length > 0 && <Form results={row.form} className="ml-auto" />}
          </span>
        </span>
      </PlaceLink>
    </li>
  );
}

export function TeamsIndex() {
  const season = useSeason();
  const t = useTranslations('v9');
  const groups = season.drawn && season.has.groups ? season.tables.map((x) => ({ key: x.group.id, name: x.group.name, teams: x.rows.map((r) => r.team) })) : [{ key: 'all', name: null as string | null, teams: season.teams }];
  return (
    <Pane className="!h-auto">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{t('words.teams')}</h1>
      <div className="site-gutter pt-6 pb-12 nav-in">
        {!season.teams.length ? <Empty>{shared('team.none')}</Empty> : groups.map((g) => (
          <section key={g.key} className="mb-9 last:mb-0">
            {g.name && <h2 className="text-[12px] font-logik-extended-bold uppercase tracking-[0.18em] pb-2" style={{ color: 'var(--ink-heading)', borderBottom: '1px solid var(--line-strong)' }}>{g.name}</h2>}
            <ul className="grid gap-x-8 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{g.teams.map((x) => <Tile key={x.id} team={x} />)}</ul>
          </section>
        ))}
      </div>
    </Pane>
  );
}

// -- A team ----------------------------------------------------------------------------------------

export const TEAM_TABS = ['roster', 'matches', 'style'] as const;
export type TeamTab = (typeof TEAM_TABS)[number];

function Tabs({ team, tab }: { team: Team; tab: TeamTab }) {
  const t = useTranslations('v9');
  return (
    <nav className="site-gutter flex gap-1 overflow-x-auto nav-noscroll" style={{ borderBottom: '1px solid var(--line)' }} aria-label={team.name}>
      {TEAM_TABS.map((x) => (
        <PlaceLink key={x} to={team.place} replace query={x === 'roster' ? undefined : { tab: x }} aria-current={x === tab ? 'page' : undefined}
          className="v9-tab relative shrink-0 inline-flex items-center h-12 px-3 text-[13.5px] font-semibold outline-none">
          {t(`team.tabs.${x}`)}
        </PlaceLink>
      ))}
    </nav>
  );
}

/** A player as a panel over the right of the team's page; the team stays in view. */
function PlayerDrawer({ team, id, tab }: { team: Team; id: string; tab: TeamTab }) {
  const season = useSeason();
  const nav = useNav();
  const t = useTranslations('v9');
  const player = season.player(team.id, id);
  const ref = useRef<HTMLDivElement>(null);
  const enter = useRef(!arrivedInTransition());
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [id]);
  const back: Place = team.place;
  const query = tab === 'roster' ? undefined : { tab };
  if (!player) return null;
  const { prev, next } = neighbours(season, player.place);
  const arrow = (to: Place | null, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]';
    return to ? <PlaceLink to={to} replace query={query} aria-label={t(side === 'left' ? 'team.prevPlayer' : 'team.nextPlayer')} className={cls}><Icon className="w-4 h-4" aria-hidden /></PlaceLink> : <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
  };
  return (
    <>
      <PlaceLink to={back} query={query} aria-label={t('team.close')} tabIndex={-1} className="v9-drawer-scrim fixed inset-0 z-[24]" />
      <aside className={cn('v9-drawer fixed right-0 z-[25] flex flex-col', enter.current && 'v9-drawer-in')} aria-label={player.name} style={{ background: 'var(--surface)', color: 'var(--ink)' }}>
        <div className="shrink-0 flex items-center gap-2 h-12 pl-4 pr-2" style={{ borderBottom: '1px solid var(--line)' }}>
          <TeamCrest team={team} size={22} />
          <span className="text-[13px] truncate" style={{ color: 'var(--ink-muted)' }}>{team.name}</span>
          <span className="ml-auto flex items-center">
            {arrow(prev, 'left')}{arrow(next, 'right')}
            <PlaceLink to={back} query={query} aria-label={t('team.close')} className="w-9 h-9 inline-flex items-center justify-center rounded-full transition-colors hover:bg-[var(--wash)]"><X className="w-4 h-4" aria-hidden /></PlaceLink>
          </span>
        </div>
        <div ref={ref} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll">
          <Pane className="!h-auto"><div key={player.id} className="site-gutter py-5 nav-in"><PlayerPanel player={player} /></div></Pane>
        </div>
      </aside>
    </>
  );
}

export function TeamPage({ id, player }: { id: string; player?: string }) {
  const season = useSeason();
  const nav = useNav();
  const team = season.team(id);
  const asked = nav.query('tab');
  const tab: TeamTab = TEAM_TABS.find((x) => x === asked) ?? 'roster';
  const touch = useRef<{ x: number; y: number } | null>(null);
  if (!team) return <NotFoundScreen />;
  const query = tab === 'roster' ? undefined : { tab };
  return (
    <>
    <Pane className="!h-auto">
      <div onTouchStart={(e) => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY }; }}
        onTouchEnd={(e) => {
          const from = touch.current;
          touch.current = null;
          if (!from || player) return;
          const p = e.changedTouches[0];
          const dx = p.clientX - from.x;
          if (Math.abs(dx) < 70 || Math.abs(p.clientY - from.y) > 50) return;
          if ((e.target as HTMLElement).closest('.v9-strip, .overflow-x-auto')) return;
          const { prev, next } = neighbours(season, team.place);
          const to = dx < 0 ? next : prev;
          if (to) nav.go(to, { query });
        }}>
        <TeamColor team={team}>
          <div className="v9-band"><TeamBand team={team} /></div>
          <Tabs team={team} tab={tab} />
          <div key={tab} className={`v9-teamtab v9-teamtab-${tab} site-gutter pt-5 pb-12 mx-auto max-w-[1100px] v9-fade`}>
            {tab === 'roster' && <RosterList team={team} selected={player ?? null} />}
            {tab === 'matches' && <TeamMatches team={team} />}
            {tab === 'style' && <TeamStyle team={team} />}
          </div>
        </TeamColor>
      </div>
    </Pane>
    {player && <TeamColor team={team}><PlayerDrawer team={team} id={player} tab={tab} /></TeamColor>}
    </>
  );
}

