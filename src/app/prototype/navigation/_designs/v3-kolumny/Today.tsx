'use client';

// Dziś, the opening column: the hero with the tournament's words and doors, and beside it, in more
// columns as the width allows, what is on: matches, the table, the record, or, before the season,
// who signed up and when it starts. Narrow, the same things stand in one column.

import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import { useNow, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, HeroWide, LiveDot, Pane, PlayerAvatar, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { Countdown, useLiveGame, clockText, MiniTable } from '../../_shared/pieces/matches';
import { newestRecord, topPlayers } from '../../_shared/season/numbers';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { useTournament } from '@/context/TournamentContext';
import { whenText } from './sections';

function Head({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return <h3 className="kol-head flex items-baseline gap-3 pb-2 mb-1"><span>{children}</span>{right && <span className="ml-auto text-[12px] font-normal tabular-nums" style={{ color: 'var(--ink-muted)' }}>{right}</span>}</h3>;
}

/** A match in two lines, each team with its score, and the time or the live mark at the side. */
export function Line({ m, now }: { m: SeasonMatch; now: number }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const side = (id: string | null, score: number | null) => {
    const team = season.team(id);
    const won = m.status === 'done' && !!m.winnerId && m.winnerId === id;
    const lost = m.status === 'done' && !!m.winnerId && m.winnerId !== id;
    return (
      <span className="flex items-center gap-2.5 min-w-0" style={{ opacity: lost ? 0.55 : 1 }}>
        <TeamCrest team={team} size={22} />
        <span className="flex-1 min-w-0 truncate text-[13.5px]" style={{ fontWeight: won ? 700 : 500 }}>{team?.name ?? shared('common.tbd')}</span>
        {score !== null && <span className="w-5 text-right font-logik-extended-bold tabular-nums text-[14px]" style={{ color: won ? 'var(--mark)' : 'var(--ink)' }}>{score}</span>}
      </span>
    );
  };
  return (
    <PlaceLink to={m.place} className="kol-row grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 px-1 py-2">
      <span className="text-[12px] tabular-nums leading-tight" style={{ color: m.status === 'live' ? 'var(--live)' : 'var(--ink-muted)' }}>
        {m.status === 'live' ? <span className="inline-flex items-center gap-1.5 font-bold"><LiveDot className="w-1.5 h-1.5" />{shared('common.live')}</span> : m.at !== null ? (m.status === 'done' ? words(m.at, season.zone).dateShort : whenText(t, season, m.at, now)) : ''}
      </span>
      <span className="grid gap-1 min-w-0">{side(m.a, m.scoreA)}{side(m.b, m.scoreB)}</span>
    </PlaceLink>
  );
}

function Versus({ m }: { m: SeasonMatch }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const now = useNow(1000);
  const game = useLiveGame(m);
  const a = season.team(m.a);
  const b = season.team(m.b);
  const live = m.status === 'live';
  return (
    <PlaceLink to={m.place} className="kol-versus group block py-4">
      <span className="flex items-center gap-2 text-[12px] mb-3" style={{ color: live ? 'var(--live)' : 'var(--ink-muted)' }}>{live && <LiveDot />}{live ? shared('common.live') : shared('schedule.next')}{live && game && <span className="ml-auto tabular-nums" style={{ color: 'var(--ink-muted)' }}>{shared('match.game', { n: game.number })} · {clockText(game.clock)}</span>}</span>
      <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <span className="flex flex-col items-center gap-2 min-w-0"><TeamCrest team={a} size={64} /><span className="w-full"><FitText text={a?.name ?? shared('common.tbd')} max={14} min={10} lines={2} className="text-center font-logik-extended-bold uppercase" /></span></span>
        <span className="text-center">
          {m.scoreA !== null ? <span className="block font-logik-extended-bold tabular-nums text-[34px] leading-none" style={{ color: 'var(--ink-title)' }}>{m.scoreA}:{m.scoreB}</span>
            : m.at !== null ? <><span className="block font-logik-extended-bold tabular-nums text-[22px] leading-none" style={{ color: 'var(--ink-title)' }}>{words(m.at, season.zone).time}</span><span className="block mt-1.5 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{m.at - now < 86_400_000 ? <Countdown to={m.at} /> : whenText(t, season, m.at, now)}</span></> : shared('common.vs')}
        </span>
        <span className="flex flex-col items-center gap-2 min-w-0"><TeamCrest team={b} size={64} /><span className="w-full"><FitText text={b?.name ?? shared('common.tbd')} max={14} min={10} lines={2} className="text-center font-logik-extended-bold uppercase" /></span></span>
      </span>
    </PlaceLink>
  );
}

function MatchesTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  const now = useNow(30_000);
  const lead = season.liveMatch ?? season.nextMatch;
  const tonight = season.today.filter((m) => m.id !== lead?.id && m.status !== 'done');
  const soon = (tonight.length ? tonight : season.upcoming.filter((m) => m.id !== lead?.id && m.a && m.b)).slice(0, 4);
  const results = season.lastResults(6);
  return (
    <div>
      {lead && <Versus m={lead} />}
      {soon.length > 0 && <section className="mt-4"><Head>{tonight.length ? t('tonight') : t('upcoming')}</Head>{soon.slice(0, 5).map((m) => <Line key={m.id} m={m} now={now} />)}</section>}
      {results.length > 0 && <section className="mt-6"><Head>{t('results')}</Head>{results.map((m) => <Line key={m.id} m={m} now={now} />)}</section>}
    </div>
  );
}

function TableTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  if (!season.tables.length) return null;
  const many = season.tables.length > 1;
  return (
    <div className="grid gap-6">
      {season.tables.slice(0, 3).map((x) => (
        <section key={x.group.id}>
          <Head right={many ? undefined : undefined}><PlaceLink to={many ? x.group.place : { kind: 'tables' }} className="hover:underline underline-offset-4">{many ? x.group.name : t('table')}</PlaceLink></Head>
          <MiniTable table={x} rows={many ? 4 : 8} title={false} />
        </section>
      ))}
    </div>
  );
}

function RecordTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  if (!season.hasStats) return null;
  const r = newestRecord(season);
  const best = topPlayers(season, null, 5);
  return (
    <div>
      {r && (
        <PlaceLink to={r.place} className="kol-record group relative block overflow-hidden" style={{ color: '#fff' }}>
          <HeroWide heroId={r.heroId} width="100%" className="absolute inset-0 !h-full transition-transform duration-500 group-hover:scale-105" style={{ aspectRatio: 'auto' }} />
          <span className="absolute inset-0" aria-hidden style={{ background: 'linear-gradient(0deg, rgba(0,0,0,.88), rgba(0,0,0,.2) 70%)' }} />
          <span className="relative flex flex-col justify-end min-h-[190px] p-4">
            <span className="text-[12px] text-white/75">{t('record')} · {r.label}</span>
            <span className="font-logik-extended-bold tabular-nums leading-none text-[44px]">{r.text}</span>
            <span className="mt-2 flex items-center gap-2 text-[13px] min-w-0"><PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={22} /><b className="truncate">{r.name}</b>{r.heroId > 0 && <span className="truncate text-white/70">{heroName(r.heroId)}</span>}</span>
          </span>
        </PlaceLink>
      )}
      {best.length > 0 && (
        <section className="mt-6">
          <Head>{t('best')}</Head>
          {best.map((p) => (
            <PlaceLink key={p.id} to={p.place} className="kol-row flex items-center gap-3 px-1 min-h-[44px]">
              <PlayerAvatar player={{ name: p.name, avatar: p.avatar }} size={28} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{p.name}</span><span className="block truncate text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{[p.role, p.team?.name].filter(Boolean).join(' · ')}</span></span>
              <span className="font-logik-extended-bold tabular-nums text-[14px]" style={{ color: 'var(--ink-heading)' }}>{p.value.toFixed(1)}</span>
            </PlaceLink>
          ))}
        </section>
      )}
    </div>
  );
}

function SignedTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  const list = [...season.teams].reverse();
  return (
    <section>
      <Head right={String(list.length)}>{t('signedTeams')}</Head>
      {list.map((x) => (
        <PlaceLink key={x.id} to={x.place} className="kol-row flex items-center gap-3 px-1 min-h-[44px]">
          <TeamCrest team={x} size={26} /><span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{x.name}</span>
        </PlaceLink>
      ))}
    </section>
  );
}

function CalendarTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  const first = season.world.matches.filter((m) => m.at !== null).sort((a, b) => a.at! - b.at!)[0];
  const rows: [string, number][] = [[t('regCloses'), season.registration.closes], [t('draw'), season.registration.draw], ...(first?.at ? [[t('firstMatch'), first.at] as [string, number]] : [])];
  const prizes = season.world.bundle.prizes;
  return (
    <div>
      <section>
        <Head>{t('timeline')}</Head>
        <ol className="kol-timeline">
          {rows.map(([label, at]) => { const w = words(at, season.zone); return <li key={label} className="relative pl-5 py-2.5"><span className="block text-[12px]" style={{ color: 'var(--ink-muted)' }}>{label}</span><span className="block font-semibold tabular-nums text-[14px]">{w.weekdayLong}, {w.dateLong}, {w.time}</span></li>; })}
        </ol>
      </section>
      {season.has.prizes && prizes.length > 0 && (
        <section className="mt-6">
          <Head><PlaceLink to={{ kind: 'prizes' }} className="hover:underline underline-offset-4">{t('prizes')}</PlaceLink></Head>
          {prizes.slice(0, 5).map((p) => <div key={p.id} className="flex gap-3 py-2 text-[13.5px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="font-semibold min-w-0 flex-1">{p.category}</span><span className="min-w-0 text-right" style={{ color: 'var(--ink-muted)' }}>{p.description}</span></div>)}
        </section>
      )}
    </div>
  );
}

function ChampionTrack() {
  const t = useTranslations('v3');
  const season = useSeason();
  const now = useNow(60_000);
  const c = season.champion;
  if (!c) return null;
  const road = season.matchesOf(c.id).filter((m) => m.stageKind === 'bracket' && m.status === 'done');
  return (
    <div>
      <PlaceLink to={c.place} className="kol-versus flex flex-col items-center gap-3 py-5 text-center">
        <span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>{t('champion')}</span>
        <TeamCrest team={c} size={96} />
        <FitText text={c.name} max={24} min={13} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />
      </PlaceLink>
      {road.length > 0 && <section className="mt-4"><Head>{t('road')}</Head>{road.map((m) => <Line key={m.id} m={m} now={now} />)}</section>}
    </div>
  );
}

function HeroTrack({ tall }: { tall: boolean }) {
  const { tournament } = useTournament();
  return (
    <div className="h-full min-h-0 flex flex-col">
      <div className={cn('min-h-0 px-2', tall ? 'flex-1 min-h-[240px] py-4' : 'py-3')}><HeroMedia /></div>
      <div className="shrink-0 px-2 pb-4">
        <h2 className="font-logik-extended-bold uppercase text-[clamp(18px,2.2cqi,30px)] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
        {tournament?.description && <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
        <HeroButtons className="mt-4" />
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"><SocialLinks size={22} className="-ml-1.5" /><Sponsors height={30} /></div>
      </div>
    </div>
  );
}

/** Dziś at any width: the hero, then the tracks that fit beside it. */
export function Today({ after }: { /** Narrow: what stands right under the hero (the phone's sections). */ after?: React.ReactNode }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const before = !season.drawn;
  const over = !!season.champion;
  const tracks: React.ReactNode[] = before
    ? [<SignedTrack key="signed" />, <CalendarTrack key="cal" />]
    : [over ? <ChampionTrack key="champ" /> : <MatchesTrack key="m" />, ...(season.tables.length ? [<TableTrack key="t" />] : []), ...(season.hasStats ? [<RecordTrack key="r" />] : []), ...(over ? [<MatchesTrack key="m2" />] : [])];
  const fit = box.w >= 1900 ? 3 : box.w >= 1280 ? 2 : box.w >= 760 ? 1 : 0;
  const beside = tracks.slice(0, fit);
  const below = fit === 0 ? tracks : tracks.slice(fit);
  return (
    <Pane className="h-full">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{shared('common.today')}</h1>
      <div ref={ref} className="h-full min-h-0 nav-in">
        {fit === 0 ? (
          <div className="h-full overflow-y-auto overflow-x-hidden nav-scroll px-3">
            <HeroTrack tall={false} />
            {after}
            {below.map((x, i) => <div key={i} className="kol-track-stack px-1 py-5">{x}</div>)}
          </div>
        ) : (
          <div className="h-full grid" style={{ gridTemplateColumns: `minmax(0,1fr) ${beside.map(() => 'minmax(0, clamp(340px, 24vw, 440px))').join(' ')}` }}>
            <div className="min-h-0 overflow-y-auto overflow-x-hidden nav-scroll px-4"><HeroTrack tall /></div>
            {beside.map((x, i) => (
              <div key={i} className="kol-track min-h-0 overflow-y-auto overflow-x-hidden nav-scroll px-5 pt-5 pb-8">
                {x}
                {i === beside.length - 1 && below.map((y, j) => <div key={j} className="mt-8">{y}</div>)}
              </div>
            ))}
          </div>
        )}
      </div>
    </Pane>
  );
}
