'use client';

// Start: one composed first screen (the organizer's media, title, description, the links row and the
// moment card that answers "what now?"), then Etap turnieju, the latest results and records, and the
// sponsors at the end. Every block is a door into its section.

import { ChevronDown, Tv, Youtube } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { FitText, HeroWide, LiveBadge, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { DiscordIcon, PrimaryLink, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { clockText, Countdown, MatchRow, untilText, useLiveGame } from '../../_shared/pieces/matches';
import type { Place } from '../../_shared/places';
import { roundName } from '../../_shared/screens/BracketScreens';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { records } from '../../_shared/season/numbers';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { TOURNAMENTS, type TournamentSlug } from '../../_shared/types';
import { MOMENTS } from './moment';
import { menuRow, Panel, usePopover } from './Popover';
import { StagePart } from './Stage';

/** Where a match stands, in plain words: its round of the playoffs, else its group and round. */
const contextOf = (season: Season, m: SeasonMatch) => (m.stageKind === 'bracket' ? roundName(m, season) : matchContext(season, m));

// -- The moment card -------------------------------------------------------------------------------

function Kicker({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 min-h-[20px]">
      <span className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: 'var(--mark)' }}>{children}</span>
      {right && <span className="ml-auto text-[12.5px] tabular-nums text-right truncate" style={{ color: 'var(--ink-muted)' }}>{right}</span>}
    </div>
  );
}

function Face({ team, text }: { team: Team | null; text: string }) {
  return (
    <span className="flex flex-col items-center gap-2 min-w-0 flex-1 basis-0">
      <TeamCrest team={team} size={64} className="drop-shadow-[0_8px_18px_rgba(0,0,0,.35)]" />
      <span className="w-full text-center"><FitText text={text} max={15} min={11} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: 'var(--ink-title)' }} /></span>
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
      <Face team={b} text={b?.name ?? shared('common.tbd')} />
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
      <Kicker right={contextOf(season, m)}><LiveBadge>{t('start.live')}</LiveBadge></Kicker>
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
  return (
    <>
      <Kicker right={contextOf(season, m)}>{t('start.next')}</Kicker>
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
  return <section className={cn('v9-moment relative p-5 sm:p-6', className)} aria-live="polite">{body}</section>;
}

// -- The links row ---------------------------------------------------------------------------------

function Editions() {
  const t = useTranslations('v9');
  const season = useSeason();
  const nav = useNav();
  const pop = usePopover();
  const others = season.world.bundle.editions.filter((e) => e.slug !== season.world.slug);
  if (!others.length) return null;
  return (
    <div ref={pop.box} className="relative">
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle} className="v9-link inline-flex items-center gap-1.5 min-h-[40px]">
        {t('links.editions')}<ChevronDown className={cn('w-3.5 h-3.5 opacity-60 transition-transform duration-200', pop.open && 'rotate-180')} aria-hidden />
      </button>
      {pop.open && (
        <Panel aria-label={t('links.editions')} className="w-[min(340px,calc(100vw-24px))] py-1.5">
          <ul>
            {others.map((e) => {
              const known = (TOURNAMENTS as readonly string[]).includes(e.slug);
              const body = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.logoUrl ? <img src={e.logoUrl} alt="" className="w-8 h-8 object-contain shrink-0" /> : <span className="w-8 h-8 shrink-0 rounded-full" style={{ background: e.primary }} />}
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{e.name}</span>
                    <span className="block text-[12.5px] truncate" style={{ color: 'var(--ink-muted)' }}>{[t('links.teams', { n: e.teams }), e.champion ? t('links.champion', { name: e.champion }) : null].filter(Boolean).join(' · ')}</span>
                  </span>
                </>
              );
              return (
                <li key={e.slug}>
                  {known
                    ? <button type="button" className={menuRow} onClick={() => { pop.setOpen(false); nav.choose({ t: e.slug as TournamentSlug }, { kind: 'start' }); }}>{body}</button>
                    : <PlaceLink to={{ kind: 'editions' }} onClick={() => pop.setOpen(false)} className={menuRow}>{body}</PlaceLink>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}

/** Discord, Zwiastun, Regulamin, Nagrody, Poprzednie edycje and the socials, on the first screen. */
function LinksRow() {
  const t = useTranslations('v9');
  const season = useSeason();
  const { tournament } = useTournament();
  return (
    <div className="v9-links flex flex-wrap items-center gap-x-6 gap-y-3 mt-5 text-[14px] font-semibold" style={{ color: 'var(--ink-heading)' }}>
      {tournament?.discordUrl && (
        <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 px-5 h-11 font-logik-extended-bold text-[12px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: '#5865F2', clipPath: CHAMFER }}>
          <DiscordIcon width={18} height={18} />{t('links.discord')}
        </a>
      )}
      {tournament?.trailerUrl && <a href={tournament.trailerUrl} target="_blank" rel="noopener noreferrer" className="v9-link inline-flex items-center gap-2 min-h-[40px]"><Youtube className="w-4 h-4" aria-hidden />{t('links.trailer')}</a>}
      {season.has.rules && <PlaceLink to={{ kind: 'rules' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.rules')}</PlaceLink>}
      {season.has.prizes && <PlaceLink to={{ kind: 'prizes' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.prizes')}</PlaceLink>}
      <Editions />
      <SocialLinks size={19} className="gap-0.5 -ml-1.5" />
    </div>
  );
}

// -- Below the first screen ------------------------------------------------------------------------

function Block({ title, to, children, className }: { title: string; to: Place; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('v9-block min-w-0', className)}>
      <PlaceLink to={to} className="v9-kicker font-logik-extended-bold block pb-2 mb-1 hover:underline underline-offset-4" style={{ borderBottom: '1px solid var(--line)' }}>{title}</PlaceLink>
      {children}
    </section>
  );
}

/** On a match day that day's matches (live, then to come, then played); otherwise the latest results, any stage. */
function Results() {
  const t = useTranslations('v9');
  const season = useSeason();
  const rank = (m: SeasonMatch) => (m.status === 'live' ? 0 : m.status === 'upcoming' ? 1 : 2);
  const today = season.today.filter((m) => m.status !== 'bye').sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? b.end - a.end : (a.at ?? 0) - (b.at ?? 0)));
  const matchday = today.length > 0;
  const list = matchday ? today : season.lastResults(6);
  if (!list.length) return null;
  return (
    <Block title={matchday ? t('start.today') : t('start.results')} to={{ kind: 'schedule' }}>
      <div className="v9-results">{list.map((m, i) => <MatchRow key={m.id} match={m} showDay={!matchday} className={cn('!min-h-[54px]', !matchday && i >= 4 && 'v9-wide-only')} />)}</div>
    </Block>
  );
}

function Records() {
  const t = useTranslations('v9');
  const season = useSeason();
  const list = season.hasStats ? [...records(season)].sort((a, b) => b.at - a.at).slice(0, 3) : [];
  if (!list.length) return null;
  return (
    <Block title={t('start.records')} to={{ kind: 'stats-page', id: 'rekordy' }}>
      <ul>
        {list.map((r) => {
          const w = words(r.at, season.zone);
          return (
            <li key={r.key} style={{ borderBottom: '1px solid var(--line)' }}>
              <PlaceLink to={r.match?.place ?? r.place} className="group flex items-center gap-3 py-2.5 transition-colors hover:bg-[var(--wash)]">
                <HeroWide heroId={r.heroId} width={64} className="shrink-0 rounded-[2px]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><span className="text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{r.label}</span><span className="font-logik-extended-bold tabular-nums text-[18px]" style={{ color: 'var(--ink-heading)' }}>{r.text}</span></span>
                  <span className="flex items-center gap-1.5 min-w-0 text-[13px]"><PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={18} /><span className="font-semibold truncate">{r.name}</span></span>
                  <span className="block text-[12px] truncate tabular-nums group-hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{[r.team && r.opponent ? `${r.team.name} vs ${r.opponent.name}` : null, w.dateLong].filter(Boolean).join(' · ')}</span>
                </span>
              </PlaceLink>
            </li>
          );
        })}
      </ul>
    </Block>
  );
}

/** Before the draw: the teams already in, the prizes, the rules, as they were. */
function SignUps() {
  const t = useTranslations('v9');
  const season = useSeason();
  const prizes = season.world.bundle.prizes;
  const rules = season.world.bundle.rules;
  return (
    <>
      {season.signedUp.length > 0 && (
        <Block title={t('start.signedUp')} to={{ kind: 'teams' }}>
          <ul className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-3">{season.signedUp.slice(-12).reverse().map((x) => <li key={x.id}><PlaceLink to={x.place} title={x.name} className="grid place-items-center p-1.5 rounded-[4px] hover:bg-[var(--wash)]"><TeamCrest team={x} size={40} /></PlaceLink></li>)}</ul>
        </Block>
      )}
      {season.has.prizes && prizes.length > 0 && <Block title={t('start.prizes')} to={{ kind: 'prizes' }}><ul>{prizes.slice(0, 4).map((p) => <li key={p.id} className="py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="block text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>{p.category}</span>{p.description}</li>)}</ul></Block>}
      {rules.length > 0 && <Block title={t('start.rules')} to={{ kind: 'rules' }}><ol>{rules.slice(0, 5).map((s, i) => <li key={s.id} className="flex gap-3 py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="tabular-nums w-4 text-right" style={{ color: 'var(--ink-muted)' }}>{i + 1}</span><span className="min-w-0">{s.title}</span></li>)}</ol></Block>}
    </>
  );
}

// -- The page --------------------------------------------------------------------------------------

export function Start() {
  const { tournament } = useTournament();
  const season = useSeason();
  const t = useTranslations('v9');
  const description = tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '');
  const sponsor = tournament?.navbarSponsor;
  const sponsors = !!sponsor?.enabled && (sponsor.slides?.length ?? 0) > 0;
  // A redesign of the moment card (WP-77, `&moment=N`) composes the first screen from the same parts.
  const { choice } = useNav();
  const Moment = MOMENTS[choice.moment]?.Hero;
  const media = <div className="v9-hero-media" aria-hidden><HeroMedia align="center" /></div>;
  const title = <h2 className="text-xl sm:text-3xl lg:text-[34px] uppercase tracking-[0.06em] font-logik-extended-bold [overflow-wrap:anywhere] leading-tight" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>;
  const about = description ? <p className="mt-3 max-w-3xl text-[15px] lg:text-base leading-relaxed border-l-2 pl-4" style={{ borderColor: 'var(--accent)', color: 'var(--ink-muted)' }}>{description}</p> : null;
  return (
    <div className="v9-start">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name ?? t('words.start')}</h1>
      <section className="v9-hero">
        <div className="v9-hero-block" data-moment={Moment ? choice.moment : undefined}>
          {Moment ? <Moment media={media} title={title} description={about} links={<LinksRow />} /> : (
            <>
              {media}
              <div className="v9-hero-text">
                <div className="min-w-0">
                  {title}
                  {about}
                  <LinksRow />
                </div>
                <MomentCard />
              </div>
            </>
          )}
        </div>
      </section>
      <StagePart />
      <div className="v9-gutter py-10 grid gap-x-12 gap-y-10 grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {season.drawn ? <><Results /><Records /></> : <SignUps />}
      </div>
      {sponsors && (
        <div className="v9-gutter">
          <div className="v9-sponsors flex justify-center py-8" style={{ borderTop: '1px solid var(--line)' }}><Sponsors height={36} /></div>
        </div>
      )}
    </div>
  );
}
