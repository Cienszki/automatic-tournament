'use client';

// The caster corner (version 1, its own frame), the door to the organizer's panel, the other editions.

import { ArrowLeft, Circle, CircleCheck, Settings } from 'lucide-react';
import React, { useState } from 'react';
import { heroName } from '@/lib/stats-lab/heroes';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import { BackgroundLayer } from '../pieces/BackgroundLayer';
import { Empty, Pane, TeamCrest } from '../pieces/basics';
import { PrimaryLink, TournamentLogo, TwitchIcon } from '../pieces/links';
import { LiveScore } from '../pieces/matches';
import { scoreOf, statsTeam } from '../pieces/team';
import { neighbours } from '../season/resolve';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { ROLES, type Team } from '../season/world';
import { TOURNAMENTS, type TournamentSlug } from '../types';
import { t } from '../text';
import { SignInButtons } from './AccountScreens';
import { matchContext } from './MatchScreen';
import { Lanes, VersusBand } from './PrepScreen';
import { Screen, type ScreenProps } from './Screen';

/** Lines worth saying on air, from the season's data. */
function talkingPoints(season: Season, a: Team, b: Team): string[] {
  const out: string[] = [];
  for (const x of [b, a]) {
    const s = statsTeam(season, x.id);
    const pick = s?.heroPicks[0];
    if (pick) out.push(t('caster.pick', { team: x.name, hero: heroName(pick.heroId), n: pick.games, wins: pick.wins }));
    const ban = s?.bansAgainst[0];
    if (ban) out.push(t('caster.ban', { team: x.name, hero: heroName(ban.heroId), n: ban.count }));
  }
  for (const role of ROLES.slice(0, 3)) {
    const pa = a.players.find((p) => p.role === role);
    const pb = b.players.find((p) => p.role === role);
    const sa = pa && scoreOf(season, pa.id);
    const sb = pb && scoreOf(season, pb.id);
    if (pa && pb && sa != null && sb != null && Math.abs(sa - sb) > 2) out.push(t('caster.lane', { role, a: pa.name, sa: sa.toFixed(1), b: pb.name, sb: sb.toFixed(1), better: sa > sb ? pa.name : pb.name }));
  }
  return out;
}

function Point({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const Icon = done ? CircleCheck : Circle;
  return <li><button type="button" aria-pressed={done} onClick={() => setDone(!done)} className={cn('flex gap-3 text-left py-1.5 text-[15px]', done && 'opacity-45 line-through')}><Icon className="w-4 h-4 mt-1 shrink-0" aria-hidden />{text}</button></li>;
}

/** A page of its own: no design draws a frame around it. */
export function CasterScreen() {
  const season = useSeason();
  const persona = usePersona();
  const nav = useNav();
  const { tournament } = useTournament();
  const list: SeasonMatch[] = [...season.live, ...season.upcoming.filter((m) => m.a && m.b)].slice(0, 6);
  const asked = nav.query('match');
  const m = list.find((x) => x.slug === asked) ?? list[0] ?? season.results[0] ?? null;
  const a = season.team(m?.a);
  const b = season.team(m?.b);
  return (
    <div className="fixed inset-0 z-[60]" style={{ background: 'var(--surface)', color: 'var(--ink)' }}>
      <BackgroundLayer lights={false} />
      <Pane className="relative z-[1] flex flex-col">
        <header className="shrink-0 site-gutter h-14 flex items-center gap-5" style={{ borderBottom: '1px solid var(--line)' }}>
          <PlaceLink to={{ kind: 'start' }} aria-label={t('places.start')} className="inline-flex items-center gap-3 py-2"><ArrowLeft className="w-4 h-4" aria-hidden /><TournamentLogo height={22} className="max-sm:max-w-[130px]" /></PlaceLink>
          <h1 data-screen-title tabIndex={-1} className="ml-auto font-logik-extended-bold text-[15px] whitespace-nowrap">{t('places.caster')}</h1>
        </header>
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden nav-scroll">
          {!persona.isCaster ? <div className="h-full flex flex-col items-center justify-center gap-5 px-6 text-center"><p className="text-lg">{t('caster.only')}</p>{persona.key === 'guest' ? <SignInButtons after={{ kind: 'caster' }} className="justify-center" /> : <PrimaryLink to={{ kind: 'start' }}>{t('places.start')}</PrimaryLink>}</div>
            : !m || !a || !b ? <Empty>{t('schedule.empty')}</Empty> : (
              <>
                <nav className="site-gutter flex gap-6 overflow-x-auto nav-noscroll" aria-label={t('places.schedule')}>
                  {list.map((x) => <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => nav.setQuery({ match: x.slug })} className={cn('shrink-0 flex items-center gap-2 py-3 text-[14px] border-b-2', x.id === m.id ? 'font-bold border-[var(--accent)]' : 'border-transparent opacity-70 hover:opacity-100')}><TeamCrest team={season.team(x.a)} size={18} />{season.team(x.a)?.name} – {season.team(x.b)?.name}<TeamCrest team={season.team(x.b)} size={18} /></button>)}
                </nav>
                <VersusBand a={a} b={b} />
                <div className="site-gutter">
                  <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 py-4 text-[15px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {m.status === 'live' ? <LiveScore match={m} /> : m.at !== null && <span>{words(m.at, season.zone).weekdayLong} {words(m.at, season.zone).date}, {words(m.at, season.zone).time}</span>}
                    <span>{matchContext(season, m)}</span><span>{t('common.bo', { n: m.bestOf })}</span>
                    {tournament?.twitchUrl && <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}><TwitchIcon width={16} height={16} />{t('caster.stream')}</a>}
                  </p>
                  <Lanes a={a} b={b} />
                  <ul className="grid gap-x-12 gap-y-1 py-6 md:grid-cols-2 xl:grid-cols-3">{talkingPoints(season, a, b).map((x) => <Point key={x} text={x} />)}</ul>
                </div>
              </>
            )}
        </div>
      </Pane>
    </div>
  );
}

/** Not the panel: the door to it. */
export function AdminScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const rows: [string, number][] = [['admin.matches', season.upcoming.filter((m) => m.a && m.b).length], ['admin.teams', season.teams.length], ['admin.results', season.results.length]];
  return (
    <Screen {...props} heading={t('places.admin')}>
      <div className="mx-auto max-w-xl py-8 flex flex-col items-center gap-8 text-center">
        <Settings className="w-14 h-14" style={{ color: 'var(--ink-heading)' }} aria-hidden />
        {persona.isOrganizer ? (
          <>
            <dl className="w-full">{rows.map(([k, n]) => <div key={k} className="flex justify-between py-3 text-lg" style={{ borderBottom: '1px solid var(--line)' }}><dt>{t(k)}</dt><dd className="font-logik-extended-bold tabular-nums">{n}</dd></div>)}</dl>
            <p style={{ color: 'var(--ink-muted)' }}>{t('admin.separate')}</p>
          </>
        ) : <p className="text-lg">{t('admin.only')}</p>}
      </div>
    </Screen>
  );
}

export function EditionsScreen(props: ScreenProps) {
  const season = useSeason();
  const nav = useNav();
  const { editions } = season.world.bundle;
  const year = (at: number | null) => (at === null ? '' : new Date(at).getUTCFullYear());
  return (
    <Screen {...props} heading={t('places.editions')}>
      <ul className="mx-auto max-w-4xl">
        {editions.map((e) => {
          const here = e.slug === season.world.slug;
          return (
            <li key={e.slug} style={{ borderBottom: '1px solid var(--line)' }}>
              <button type="button" disabled={here} aria-current={here ? 'true' : undefined} onClick={() => { const slug = TOURNAMENTS.find((x): x is TournamentSlug => x === e.slug); if (slug) nav.choose({ t: slug }, { kind: 'start' }); }}
                className="w-full flex items-center gap-5 py-5 px-2 text-left hover:bg-[var(--wash)] disabled:hover:bg-transparent">
                <span className="w-24 sm:w-40 h-16 shrink-0 grid place-items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.logoUrl ? <img src={e.logoUrl} alt="" className="max-w-full max-h-full object-contain" /> : <span className="w-1.5 h-12" style={{ background: e.primary }} />}
                </span>
                <span className="flex-1 min-w-0"><span className="block font-logik-extended-bold text-lg sm:text-xl [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{e.name}</span><span className="block text-[14px]" style={{ color: 'var(--ink-muted)' }}>{[year(e.startsAt), t('common.teams', { n: e.teams }), e.champion && !here ? t('editions.champion', { team: e.champion }) : null].filter(Boolean).join(' · ')}</span></span>
                {here && <span className="text-[14px]" style={{ color: 'var(--ink-heading)' }}>{t('editions.here')}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

/** The places before and after this one, as two links; for designs that want them. */
export function NeighbourLinks({ className }: { className?: string }) {
  const season = useSeason();
  const { place } = useNav();
  const { prev, next } = neighbours(season, place);
  return <span className={cn('inline-flex gap-4', className)}>{prev && <PlaceLink to={prev} replace rel="prev">{t('common.prev')}</PlaceLink>}{next && <PlaceLink to={next} replace rel="next">{t('common.next')}</PlaceLink>}</span>;
}
