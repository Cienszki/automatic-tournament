'use client';

// Start: the hero with one moment card that answers "what now?", the visitor's own line, the edition
// of the day (each block a door into its section), then the community.

import { ArrowRight, Tv, Youtube } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, Form, LiveBadge, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { DiscordIcon, PrimaryLink, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { clockText, Countdown, MatchRow, MiniTable, RecordCard, untilText, useLiveGame } from '../../_shared/pieces/matches';
import type { Place } from '../../_shared/places';
import { roundName } from '../../_shared/screens/BracketScreens';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { newestRecord } from '../../_shared/season/numbers';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { useTodos } from './Header';

// -- The moment card -------------------------------------------------------------------------------

function Kicker({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 min-h-[20px]">
      <span className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: 'var(--mark)' }}>{children}</span>
      {right && <span className="ml-auto text-[12.5px] tabular-nums text-right truncate" style={{ color: 'var(--ink-muted)' }}>{right}</span>}
    </div>
  );
}

function Face({ team, text, right }: { team: Team | null; text: string; right?: boolean }) {
  return (
    <span className={cn('flex flex-col items-center gap-2 min-w-0 flex-1 basis-0')}>
      <TeamCrest team={team} size={64} className="drop-shadow-[0_8px_18px_rgba(0,0,0,.35)]" />
      <span className={cn('w-full text-center', right && '')}><FitText text={text} max={15} min={11} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: 'var(--ink-title)' }} /></span>
    </span>
  );
}

function Versus({ m, middle }: { m: SeasonMatch; middle: React.ReactNode }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  return (
    <PlaceLink to={m.place} className="v9-versus group flex items-center gap-3 mt-4 -mx-2 px-2 py-2 rounded-[4px] transition-colors hover:bg-[var(--wash)]">
      <Face team={a} text={a?.name ?? shared('common.tbd')} />
      <span className="shrink-0 flex flex-col items-center text-center min-w-[96px]">{middle}</span>
      <Face team={b} text={b?.name ?? shared('common.tbd')} right />
    </PlaceLink>
  );
}

const ghost = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded-full transition-colors hover:bg-[var(--wash)] whitespace-nowrap';

function LiveCard({ m }: { m: SeasonMatch }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const game = useLiveGame(m);
  const { tournament } = useTournament();
  const others = season.live.filter((x) => x.id !== m.id);
  return (
    <>
      <Kicker right={matchContext(season, m)}><LiveBadge>{t('start.live')}</LiveBadge></Kicker>
      <Versus m={m} middle={(
        <>
          <span className="font-logik-extended-bold tabular-nums text-[44px] leading-none" style={{ color: 'var(--ink-heading)' }}>{m.scoreA ?? 0}<span className="mx-1.5 opacity-40">:</span>{m.scoreB ?? 0}</span>
          {game && <span className="mt-2 text-[12.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('start.game', { n: game.number })} · {clockText(game.clock)}</span>}
        </>
      )} />
      <div className="flex flex-wrap items-center gap-2 mt-4">
        {tournament?.twitchUrl && <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 font-logik-extended-bold text-[12.5px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: 'var(--accent)', clipPath: CHAMFER }}><Tv className="w-4 h-4" aria-hidden />{t('start.watch')}</a>}
        <PlaceLink to={m.place} className={ghost} style={{ color: 'var(--ink-heading)' }}>{t('start.details')}</PlaceLink>
      </div>
      {others.length > 0 && (
        <ul className="mt-3 pt-3 grid gap-1" style={{ borderTop: '1px solid var(--line)' }}>
          {others.map((x) => (
            <li key={x.id}><PlaceLink to={x.place} className="flex items-center gap-2 text-[13px] py-1 hover:underline underline-offset-4"><TeamCrest team={season.team(x.a)} size={18} /><span className="truncate">{season.team(x.a)?.name}</span><span className="font-bold tabular-nums">{x.scoreA}:{x.scoreB}</span><span className="truncate">{season.team(x.b)?.name}</span><TeamCrest team={season.team(x.b)} size={18} /></PlaceLink></li>
          ))}
        </ul>
      )}
    </>
  );
}

function NextCard({ m }: { m: SeasonMatch }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const w = m.at === null ? null : words(m.at, season.zone);
  const a = season.team(m.a);
  const b = season.team(m.b);
  const ours = persona.team && (m.a === persona.team.id || m.b === persona.team.id);
  const bracket = season.phase === 'bracket' ? [...new Set(season.bracket.filter((x) => x.status !== 'bye').map((x) => roundName(x, season)))] : [];
  const here = m.stageKind === 'bracket' ? roundName(m, season) : null;
  return (
    <>
      <Kicker right={matchContext(season, m)}>{bracket.length ? t('start.path') : t('start.next')}</Kicker>
      {bracket.length > 1 && (
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 text-[12px]">
          {bracket.map((r, i) => (
            <li key={r} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="w-3 h-px" style={{ background: 'var(--line-strong)' }} />}
              <span className={cn('whitespace-nowrap', r === here ? 'font-bold' : '')} style={{ color: r === here ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{r}</span>
            </li>
          ))}
        </ol>
      )}
      <Versus m={m} middle={w ? (
        <>
          <span className="text-[12px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-muted)' }}>{w.weekdayLong}</span>
          <span className="font-logik-extended-bold tabular-nums text-[30px] leading-none mt-1" style={{ color: 'var(--ink-heading)' }}>{w.time}</span>
          <span className="mt-1.5 text-[12.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.dateLong}, {untilText(m.at!, now)}</span>
        </>
      ) : <span className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.toBeSet')}</span>} />
      {ours && a && b && (
        <div className="flex flex-wrap gap-2 mt-3">
          <PrimaryLink to={{ kind: 'prep', pair: [a.slug, b.slug] }} className="!px-5 !py-2.5 !text-[12.5px]">{t('start.prep')}</PrimaryLink>
        </div>
      )}
    </>
  );
}

function RegistrationCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const closes = words(season.registration.closes, season.zone);
  const teams = season.signedUp;
  const shown = teams.slice(-11).reverse();
  return (
    <>
      <Kicker right={t('start.closes', { date: closes.dateLong, time: closes.time })}>{t('start.registration')}</Kicker>
      <Countdown to={season.registration.closes} className="block mt-3 font-logik-extended-bold text-[40px] leading-none text-[color:var(--ink-heading)]" />
      {teams.length > 0 && (
        <PlaceLink to={{ kind: 'teams' }} className="group flex items-center gap-3 mt-4">
          <span className="flex -space-x-1.5">{shown.map((x) => <TeamCrest key={x.id} team={x} size={26} className="rounded-full" />)}</span>
          <span className="text-[13px] group-hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('start.in', { n: teams.length })}</span>
        </PlaceLink>
      )}
      <div className="mt-5">
        {persona.team
          ? <PlaceLink to={persona.team.place} className="inline-flex items-center gap-2.5 text-[14px] font-semibold"><TeamCrest team={persona.team} size={24} />{t('start.yourTeamIn')}</PlaceLink>
          : <PrimaryLink to={{ kind: 'account', tab: 'register' }}>{t('start.register')}</PrimaryLink>}
      </div>
    </>
  );
}

function DrawCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const w = words(season.registration.draw, season.zone);
  return (
    <>
      <Kicker right={t('start.drawAt', { date: w.dateLong, time: w.time })}>{t('start.draw')}</Kicker>
      <Countdown to={season.registration.draw} className="block mt-3 font-logik-extended-bold text-[40px] leading-none text-[color:var(--ink-heading)]" />
      <PlaceLink to={{ kind: 'teams' }} className="group flex items-center gap-3 mt-4">
        <span className="flex -space-x-1.5">{season.signedUp.slice(0, 11).map((x) => <TeamCrest key={x.id} team={x} size={26} className="rounded-full" />)}</span>
        <span className="text-[13px] group-hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('start.in', { n: season.signedUp.length })}</span>
      </PlaceLink>
    </>
  );
}

function ChampionCard({ team }: { team: Team }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const final = [...season.bracket].sort((a, b) => b.end - a.end).find((m) => !m.nextWinner && m.side !== 'third_place' && m.status === 'done');
  const opp = final ? season.opponent(final, team.id) : null;
  const score = final ? (final.a === team.id ? `${final.scoreA}:${final.scoreB}` : `${final.scoreB}:${final.scoreA}`) : null;
  return (
    <>
      <Kicker>{t('start.champion')}</Kicker>
      <PlaceLink to={team.place} className="group flex items-center gap-5 mt-4">
        <span className="relative shrink-0">
          <span aria-hidden className="absolute inset-[-18%] rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--mark) 40%, transparent), transparent 70%)' }} />
          <TeamCrest team={team} size={88} className="relative" />
        </span>
        <span className="min-w-0 flex-1">
          <FitText text={team.name} max={30} min={16} lines={2} className="font-logik-extended-bold uppercase leading-tight group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }} />
          {final && opp && <span className="block mt-1.5 text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('start.final', { score: score ?? '' })} · {opp.name}</span>}
        </span>
      </PlaceLink>
    </>
  );
}

function MomentCard({ className }: { className?: string }) {
  const season = useSeason();
  const persona = usePersona();
  const mine = persona.team ? season.nextOf(persona.team.id) : null;
  let body: React.ReactNode = null;
  if (season.registrationOpen) body = <RegistrationCard />;
  else if (season.phase === 'draw') body = <DrawCard />;
  else if (season.liveMatch) body = <LiveCard m={season.liveMatch} />;
  else if (season.champion) body = <ChampionCard team={season.champion} />;
  else {
    const next = mine?.status === 'upcoming' && mine.a && mine.b ? mine : season.nextMatch;
    if (next) body = <NextCard m={next} />;
  }
  if (!body) return null;
  return (
    <section className={cn('v9-moment relative p-5 sm:p-6', className)} aria-live="polite">
      {body}
    </section>
  );
}

// -- The visitor's own line ------------------------------------------------------------------------

function MyLine() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const todos = useTodos();
  const team = persona.team;
  if (!team || !season.drawn) return null;
  const m = season.nextOf(team.id);
  const opp = m ? season.opponent(m, team.id) : null;
  if (!m || !opp) return null;
  const w = m.at === null ? null : words(m.at, season.zone);
  return (
    <div className="site-gutter">
      <p className="v9-myline flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-[14px]" style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
        <TeamCrest team={team} size={22} />
        <span style={{ color: 'var(--ink-muted)' }}>{t('start.mine')}:</span>
        <PlaceLink to={m.place} className="font-semibold hover:underline underline-offset-4 tabular-nums">
          {m.status === 'live' ? t('start.mineLive', { team: opp.name }) : t('start.mineNext', { team: opp.name, day: w?.weekday ?? '', time: w?.time ?? '' })}
        </PlaceLink>
        {persona.isCaptain && todos.roster && <><span aria-hidden style={{ color: 'var(--ink-muted)' }}>·</span><PlaceLink to={{ kind: 'account', tab: 'roster' }} className="font-semibold hover:underline underline-offset-4" style={{ color: 'var(--mark)' }}>{t('start.setRoster')}</PlaceLink></>}
        {persona.isCaptain && todos.availability && <><span aria-hidden style={{ color: 'var(--ink-muted)' }}>·</span><PlaceLink to={{ kind: 'account', tab: 'availability' }} className="font-semibold hover:underline underline-offset-4" style={{ color: 'var(--mark)' }}>{t('start.setAvailability')}</PlaceLink></>}
      </p>
    </div>
  );
}

// -- The edition of the day ------------------------------------------------------------------------

function Block({ title, to, children }: { title: string; to: Place; children: React.ReactNode }) {
  return (
    <section className="v9-block min-w-0">
      <PlaceLink to={to} className="group flex items-center gap-2 pb-2 mb-1" style={{ borderBottom: '1px solid var(--line)' }}>
        <h2 className="text-[12px] font-logik-extended-bold uppercase tracking-[0.18em]" style={{ color: 'var(--ink-heading)' }}>{title}</h2>
        <ArrowRight className="w-3.5 h-3.5 ml-auto opacity-0 -translate-x-1 transition-[opacity,transform] duration-200 group-hover:opacity-70 group-hover:translate-x-0 group-focus-visible:opacity-70" aria-hidden />
      </PlaceLink>
      <Pane className="!h-auto">{children}</Pane>
    </section>
  );
}

function FormTeam() {
  const t = useTranslations('v9');
  const season = useSeason();
  const best = season.teams.map((x) => ({ x, s: season.streakOf(x.id) })).filter((y) => y.s?.result === 'W').sort((a, b) => b.s!.length - a.s!.length)[0];
  if (!best) return null;
  const row = season.tableOf(best.x.id)?.rows.find((r) => r.team.id === best.x.id);
  const next = season.nextOf(best.x.id);
  const opp = next ? season.opponent(next, best.x.id) : null;
  return (
    <Block title={t('start.form')} to={best.x.place}>
      <PlaceLink to={best.x.place} className="flex items-center gap-4 pt-3 group">
        <TeamCrest team={best.x} size={56} />
        <span className="min-w-0 flex-1">
          <FitText text={best.x.name} max={18} min={13} lines={2} className="font-logik-extended-bold uppercase group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }} />
          <span className="block text-[13px] mt-1" style={{ color: 'var(--mark)' }}>{t('start.streak', { n: best.s!.length })}</span>
        </span>
      </PlaceLink>
      <div className="flex items-center justify-between gap-3 mt-3 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
        {row && row.form.length > 0 && <Form results={row.form} />}
        {opp && next && <span className="truncate">{shared('common.vs')} {opp.name}{next.at !== null && `, ${words(next.at, season.zone).weekday} ${words(next.at, season.zone).time}`}</span>}
      </div>
    </Block>
  );
}

function EditionOfTheDay() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const blocks: React.ReactNode[] = [];
  if (!season.drawn) {
    if (season.signedUp.length) {
      blocks.push(
        <Block key="teams" title={t('start.signedUp')} to={{ kind: 'teams' }}>
          <ul className="grid grid-cols-4 gap-2 pt-3">{season.signedUp.slice(-12).reverse().map((x) => <li key={x.id}><PlaceLink to={x.place} title={x.name} className="grid place-items-center p-1.5 rounded-[4px] hover:bg-[var(--wash)]"><TeamCrest team={x} size={40} /></PlaceLink></li>)}</ul>
        </Block>,
      );
    }
    const prizes = season.world.bundle.prizes;
    if (season.has.prizes && prizes.length) {
      blocks.push(<Block key="prizes" title={t('start.prizes')} to={{ kind: 'prizes' }}><ul>{prizes.slice(0, 4).map((p) => <li key={p.id} className="py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="block text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>{p.category}</span>{p.description}</li>)}</ul></Block>);
    }
    const rules = season.world.bundle.rules;
    if (rules.length) {
      blocks.push(<Block key="rules" title={t('start.rules')} to={{ kind: 'rules' }}><ol>{rules.slice(0, 5).map((s, i) => <li key={s.id} className="flex gap-3 py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="tabular-nums w-4 text-right" style={{ color: 'var(--ink-muted)' }}>{i + 1}</span><span className="min-w-0">{s.title}</span></li>)}</ol></Block>);
    }
  } else {
    const results = season.lastResults(4);
    if (results.length) blocks.push(<Block key="results" title={t('start.results')} to={{ kind: 'schedule' }}>{results.map((m) => <MatchRow key={m.id} match={m} className="!min-h-[52px]" />)}</Block>);
    else if (season.upcoming.length) blocks.push(<Block key="next" title={shared('schedule.next')} to={{ kind: 'schedule' }}>{season.upcoming.slice(0, 4).map((m) => <MatchRow key={m.id} match={m} className="!min-h-[52px]" />)}</Block>);
    const table = (persona.team && season.tableOf(persona.team.id)) || season.tables[0];
    if (table) blocks.push(<Block key="table" title={season.tables.length > 1 ? table.group.name : t('start.table')} to={season.tables.length > 1 ? table.group.place : { kind: 'tables' }}><MiniTable table={table} rows={5} around={persona.team?.id} title={false} /></Block>);
    const record = season.hasStats ? newestRecord(season) : null;
    if (record) blocks.push(<Block key="record" title={t('start.record')} to={{ kind: 'stats-page', id: 'rekordy' }}><RecordCard record={record} className="mt-3 rounded-[4px]" /></Block>);
    const form = <FormTeam key="form" />;
    blocks.push(form);
  }
  if (!blocks.length) return null;
  return (
    <Pane className="!h-auto">
      <div className="site-gutter py-10 grid gap-x-10 gap-y-10 grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">{blocks}</div>
    </Pane>
  );
}

// -- Community -------------------------------------------------------------------------------------

function Community() {
  const t = useTranslations('v9');
  const { tournament } = useTournament();
  return (
    <div className="site-gutter">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-7" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {tournament?.discordUrl && (
            <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 px-5 py-3 font-logik-extended-bold text-[12.5px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: '#5865F2', clipPath: CHAMFER }}>
              <DiscordIcon width={18} height={18} />{t('start.discord')}
            </a>
          )}
          {tournament?.trailerUrl && <a href={tournament.trailerUrl} target="_blank" rel="noopener noreferrer" className={ghost} style={{ color: 'var(--ink-heading)', border: '1px solid var(--line)' }}><Youtube className="w-4 h-4" aria-hidden />{shared('start.trailer')}</a>}
          <SocialLinks size={22} />
        </div>
        <Sponsors height={40} />
      </div>
    </div>
  );
}

// -- The page --------------------------------------------------------------------------------------

export function Start() {
  const { tournament } = useTournament();
  const t = useTranslations('v9');
  return (
    <div className="v9-start">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name ?? t('words.start')}</h1>
      <section className="v9-hero flex flex-col">
        <div className="v9-hero-media relative flex-1 min-h-0 grid items-center py-4 lg:py-6 px-4 sm:px-8 lg:px-12"><HeroMedia /></div>
        <div className="site-gutter shrink-0 pb-6 lg:pb-8 grid gap-6 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] items-end">
          <div className="min-w-0 max-lg:order-2">
            <h2 className="text-xl sm:text-3xl lg:text-[34px] uppercase tracking-[0.06em] font-logik-extended-bold [overflow-wrap:anywhere] leading-tight" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
            {tournament?.description && <p className="mt-3 max-w-3xl text-[15px] lg:text-base leading-relaxed border-l-2 pl-4" style={{ borderColor: 'var(--accent)', color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
          </div>
          <MomentCard className="max-lg:order-1" />
        </div>
      </section>
      <MyLine />
      <EditionOfTheDay />
      <Community />
    </div>
  );
}
