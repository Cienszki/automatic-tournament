'use client';

// The front page: masthead, the lead, the stories by weight, the agate (results, table, schedule),
// the tournament's own band with its video, the numbers, the imprint. No boxes: column rules,
// hairlines and the size of the type carry the order.

import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { heroName } from '@/lib/stats-lab/heroes';
import { useMyTeam, useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { FitText, LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors, TournamentLogo, TwitchIcon } from '../../_shared/pieces/links';
import { Countdown, LiveScore, untilText } from '../../_shared/pieces/matches';
import { records } from '../../_shared/season/numbers';
import { statsPages } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { t as shared } from '../../_shared/text';
import { BracketPhoto, CrestPhoto, HeroPhoto, VersusPhoto } from './art';
import { useEdition, useMine, type Lead, type Story } from './edition';
import { SpisButton, You } from './you';

const KICK = 'font-logik-extended-bold text-[13px] sm:text-[14px] leading-tight';

export function Kicker({ children, live, className }: { children: React.ReactNode; live?: boolean; className?: string }) {
  return <p className={cn(KICK, 'flex items-center gap-2', className)} style={{ color: live ? 'var(--live)' : 'var(--mark)' }}>{live && <LiveDot />}{children}</p>;
}

/** A headline with the line that is drawn under it on hover and focus. */
export function Headline({ text, max, min = 16, lines = 3, className }: { text: string; max: number; min?: number; lines?: number; className?: string }) {
  return (
    <span className={cn('relative block', className)}>
      <FitText text={text} max={max} min={min} lines={lines} className="font-logik-extended-bold" style={{ color: 'var(--ink-title)' }} />
      <span aria-hidden className="absolute left-0 right-0 -bottom-1 h-[2px] origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" style={{ background: 'var(--accent)' }} />
    </span>
  );
}

// ---------------------------------------------------------------- masthead

function Masthead() {
  const t = useTranslations('v1');
  const season = useSeason();
  const now = words(useNow(60_000), season.zone);
  const { tournament } = useTournament();
  const unit = season.units[season.unitIndex];
  const where = !season.drawn ? t('kicker.registration') : season.phase === 'over' ? t('kicker.champion') : unit && season.format !== 'mmr-limited' ? unit.label : '';
  const name = tournament?.name ?? '';
  return (
    <header className="v1-gutter pt-2 sm:pt-3">
      <div className="flex items-center gap-3 min-h-10 text-[13px] sm:text-[14px]" style={{ color: 'var(--ink-muted)' }}>
        <span className="truncate first-letter:uppercase">{now.weekdayLong}, {now.dateLong}</span>
        {where && <span className="hidden sm:inline truncate" style={{ color: 'var(--ink)' }}>{where}</span>}
        <span className="ml-auto flex items-center"><You /><SpisButton className="hidden sm:inline-flex ml-2" /></span>
      </div>
      <div className="flex items-center gap-3 sm:gap-5 pt-1 pb-2 sm:pb-3">
        <TournamentLogo kind="organizer" height={52} className="hidden sm:block !w-[clamp(40px,4vw,72px)] !h-[clamp(40px,4vw,72px)] rounded-full" />
        <h1 data-screen-title tabIndex={-1} className="flex-1 min-w-0 v1-nameplate">
          <FitText text={name} max={104} min={22} lines={1} className="font-logik-extended-bold uppercase tracking-[0.01em] leading-none" style={{ color: 'var(--ink-title)', fontFamily: 'var(--tournament-header-font)' }} />
        </h1>
      </div>
      <div aria-hidden className="h-[5px]" style={{ borderTop: '3px solid var(--ink-title)', borderBottom: '1px solid var(--ink-title)' }} />
    </header>
  );
}

// ---------------------------------------------------------------- the lead

function MatchLead({ lead }: { lead: Extract<Lead, { kind: 'match' }> }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const now = useNow(30_000);
  const { tournament } = useTournament();
  const m = lead.match;
  const a = season.team(m.a)?.name ?? shared('common.tbd');
  const b = season.team(m.b)?.name ?? shared('common.tbd');
  const w = words(m.at ?? m.start, season.zone);
  const context = lead.bracket ? [matchContext(season, m)] : [matchContext(season, m)];
  const center = lead.live
    ? <span className="font-logik-extended-bold tabular-nums leading-none text-[clamp(40px,6.4vw,124px)] drop-shadow-[0_6px_30px_rgba(0,0,0,.8)]">{m.scoreA}:{m.scoreB}</span>
    : <span className="flex flex-col items-center leading-none drop-shadow-[0_6px_30px_rgba(0,0,0,.8)]"><span className="font-logik-extended-bold tabular-nums text-[clamp(30px,4.2vw,92px)]">{w.time}</span><span className="mt-2 text-[clamp(13px,1.2vw,20px)] text-white/80 first-letter:uppercase">{w.weekdayLong}</span></span>;
  const recA = m.a ? season.recordOfTeam(m.a) : null;
  const recB = m.b ? season.recordOfTeam(m.b) : null;
  const rec = (r: { w: number; d: number; l: number } | null) => (r && r.w + r.d + r.l ? (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`) : null);
  return (
    <article>
      <PlaceLink to={m.place} data-story className="group block v1-focus">
        {lead.bracket && !lead.live
          ? <BracketPhoto next={m} className="h-[clamp(190px,25vw,46vh)] max-sm:-mx-4" />
          : <VersusPhoto match={m} center={center} className="h-[clamp(190px,25vw,46vh)] max-sm:-mx-4" />}
        <Kicker live={lead.live} className="mt-4">{[t(lead.live ? 'kicker.live' : lead.bracket ? 'kicker.bracket' : 'kicker.next'), ...context].filter(Boolean).join(' · ')}</Kicker>
        <Headline text={`${a} – ${b}`} max={76} min={26} lines={2} className="mt-1" />
      </PlaceLink>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[15px] sm:text-[17px]">
        {lead.live ? <LiveScore match={m} className="text-[15px]" /> : (
          <span className="tabular-nums" style={{ color: 'var(--ink)' }}>
            <span className="first-letter:uppercase inline-block">{w.weekdayLong}</span> {w.dateLong}, {w.time}
            <span className="ml-3 font-logik-extended-bold" style={{ color: 'var(--ink-heading)' }}>{m.at && m.at - now < 2 * 3600_000 ? <Countdown to={m.at} /> : untilText(m.at ?? m.start, now)}</span>
          </span>
        )}
        {(rec(recA) || rec(recB)) && <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{rec(recA) ?? '0–0'} · {rec(recB) ?? '0–0'}</span>}
        <span className="flex gap-5 ml-auto">
          {lead.live && tournament?.twitchUrl && <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" className="v1-focus inline-flex items-center gap-2 font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}><TwitchIcon width={16} height={16} />{t('watch')}</a>}
          {m.a && m.b && !lead.live && <PlaceLink to={{ kind: 'prep', pair: [season.team(m.a)!.slug, season.team(m.b)!.slug] }} className="v1-focus font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{t('prep')}</PlaceLink>}
        </span>
      </div>
    </article>
  );
}

function RegistrationLead() {
  const t = useTranslations('v1');
  const season = useSeason();
  const { tournament } = useTournament();
  const closes = words(season.registration.closes, season.zone);
  return (
    <article>
      <div data-story className="max-sm:-mx-4 h-[clamp(200px,27vw,48vh)] grid">
        <HeroMedia className="!h-full !max-h-none !aspect-auto" />
      </div>
      <Kicker className="mt-4">{t(season.registrationOpen ? 'kicker.registration' : 'kicker.registration')} · {t('deck.closes', { date: closes.dateLong, time: closes.time })}</Kicker>
      <PlaceLink to={{ kind: 'account', tab: 'register' }} className="group block v1-focus mt-1">
        <Headline text={tournament?.heroTitle || t(season.registrationOpen ? 'head.registration' : 'head.closed')} max={72} min={24} lines={2} />
      </PlaceLink>
      {tournament?.description && <p className="mt-3 max-w-[62ch] text-[15px] sm:text-[17px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <HeroButtons />
        {season.registrationOpen && <span className="tabular-nums text-[15px]" style={{ color: 'var(--ink)' }}>{t('until')} <Countdown to={season.registration.closes} className="font-logik-extended-bold" /></span>}
      </div>
      {season.signedUp.length > 0 && (
        <div className="mt-5 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
          <PlaceLink to={{ kind: 'teams' }} className="group v1-focus inline-block mb-2"><Kicker>{t('deck.signed', { n: season.signedUp.length })}</Kicker></PlaceLink>
          <ul className="flex flex-wrap gap-2">
            {season.signedUp.map((x) => <li key={x.id}><PlaceLink to={x.place} title={x.name} className="v1-focus block transition-transform hover:-translate-y-0.5"><TeamCrest team={x} size={40} alt={x.name} /></PlaceLink></li>)}
          </ul>
        </div>
      )}
    </article>
  );
}

function ChampionLead({ lead }: { lead: Extract<Lead, { kind: 'champion' }> }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const { team, final } = lead;
  const opp = final ? season.opponent(final, team.id) : null;
  const score = final ? (final.a === team.id ? `${final.scoreA}:${final.scoreB}` : `${final.scoreB}:${final.scoreA}`) : '';
  const road = season.matchesOf(team.id).filter((m) => m.stageKind === 'bracket' && m.status === 'done');
  return (
    <article>
      <PlaceLink to={team.place} data-story className="group block v1-focus">
        <CrestPhoto team={team} className="h-[clamp(200px,27vw,48vh)] max-sm:-mx-4" />
        <Kicker className="mt-4">{t('kicker.champion')}</Kicker>
        <Headline text={t('head.champion', { team: team.name })} max={76} min={24} lines={2} className="mt-1" />
      </PlaceLink>
      {opp && <p className="mt-3 text-[15px] sm:text-[17px]" style={{ color: 'var(--ink)' }}>{t('deck.final', { score, team: opp.name })}</p>}
      {road.length > 0 && (
        <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
          <Kicker className="mb-1">{t('road')}</Kicker>
          <ol className="flex flex-wrap gap-x-6 gap-y-1">
            {road.map((m) => { const o = season.opponent(m, team.id); return <li key={m.id}><PlaceLink to={m.place} className="v1-focus inline-flex items-center gap-2 py-1 text-[14px] hover:underline underline-offset-4"><TeamCrest team={o} size={20} />{o?.name}<b className="tabular-nums" style={{ color: m.winnerId === team.id ? 'var(--win)' : 'var(--loss)' }}>{m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</b></PlaceLink></li>; })}
          </ol>
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------- stories

function StoryArt({ s }: { s: Story }) {
  const season = useSeason();
  const figure = s.figure && <span className="absolute left-[6%] bottom-[10%] font-logik-extended-bold tabular-nums leading-none text-[clamp(38px,4.4vw,86px)] drop-shadow-[0_4px_20px_rgba(0,0,0,.8)]">{s.figure}</span>;
  const box = 'h-[clamp(130px,11vw,280px)]';
  if (s.match && (s.kind === 'result' || s.kind === 'next' || s.kind === 'tonight')) {
    const w = words(s.match.at ?? s.match.start, season.zone);
    const center = <span className="font-logik-extended-bold tabular-nums text-[clamp(26px,3vw,60px)] drop-shadow-[0_4px_20px_rgba(0,0,0,.8)]">{s.kind === 'result' || s.kind === 'tonight' ? `${s.match.scoreA}:${s.match.scoreB}` : w.time}</span>;
    return <VersusPhoto match={s.match} center={center} className={box} />;
  }
  if (s.heroId && s.heroId > 0) return <HeroPhoto heroId={s.heroId} className={box}>{figure}</HeroPhoto>;
  if (s.teams[0]) return <CrestPhoto team={s.teams[0]} className={box}>{figure}</CrestPhoto>;
  return null;
}

function StoryBlock({ s, size }: { s: Story; size: 'major' | 'minor' }) {
  return (
    <PlaceLink to={s.place} data-story className="group block v1-focus">
      {size === 'major' && <StoryArt s={s} />}
      <Kicker live={s.kind === 'tonight'} className={size === 'major' ? 'mt-3' : ''}>{s.kicker}</Kicker>
      <span className="flex items-start gap-3 mt-1">
        {size === 'minor' && s.figure && <span className="font-logik-extended-bold tabular-nums leading-[0.9] text-[clamp(30px,2.6vw,52px)]" style={{ color: 'var(--ink-heading)' }}>{s.figure}</span>}
        <Headline text={s.headline} max={size === 'major' ? 30 : 22} min={15} lines={3} className="flex-1 min-w-0" />
      </span>
      {s.deck && <span className="block mt-1.5 text-[14px] sm:text-[15px] leading-snug" style={{ color: 'var(--ink-muted)' }}>{s.deck}</span>}
    </PlaceLink>
  );
}

function MineColumn() {
  const mine = useMine();
  if (!mine) return null;
  return (
    <section className="pb-4 mb-4" style={{ borderBottom: '1px solid var(--line-strong)' }}>
      <PlaceLink to={mine.place} data-story className="group v1-focus flex items-center gap-3">
        {mine.team && <TeamCrest team={mine.team} size={44} />}
        <span className="min-w-0 flex-1">
          <Kicker>{mine.kicker}</Kicker>
          <Headline text={mine.title} max={26} min={15} lines={2} />
        </span>
      </PlaceLink>
      {mine.line && <p className="mt-1.5 text-[14px] sm:text-[15px] first-letter:uppercase" style={{ color: 'var(--ink)' }}>{mine.line}</p>}
      {mine.links.length > 0 && <p className="mt-1 flex flex-wrap gap-x-4">{mine.links.map((l) => <PlaceLink key={l.label} to={l.place} className="v1-focus py-1 text-[14px] font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{l.label}</PlaceLink>)}</p>}
    </section>
  );
}

// ---------------------------------------------------------------- agate

function AgateHead({ to, children }: { to: Place; children: React.ReactNode }) {
  return (
    <PlaceLink to={to} className="group v1-focus flex items-baseline justify-between pb-1.5 mb-1" style={{ borderBottom: '2px solid var(--ink-title)' }}>
      <h2 className="font-logik-extended-bold text-[18px] sm:text-[20px]" style={{ color: 'var(--ink-title)' }}>{children}</h2>
      <span aria-hidden className="text-[18px] transition-transform group-hover:translate-x-1" style={{ color: 'var(--ink-muted)' }}>›</span>
    </PlaceLink>
  );
}

function ResultLine({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  const side = (x: typeof a, won: boolean, right?: boolean) => (
    <span className={cn('flex-1 min-w-0 flex items-center gap-2', right && 'flex-row-reverse text-right')}>
      <TeamCrest team={x} size={20} />
      <span className={cn('min-w-0 truncate text-[14px]', won && 'font-bold')} style={{ color: won ? 'var(--ink)' : 'var(--ink-muted)' }}>{x?.name}</span>
    </span>
  );
  return (
    <li style={{ borderBottom: '1px solid var(--line)' }}>
      <PlaceLink to={m.place} className="v1-focus flex items-center gap-2 py-1.5 hover:bg-[var(--wash)]">
        {side(a, m.winnerId === m.a, true)}
        <span className="w-11 text-center font-logik-extended-bold tabular-nums text-[15px]" style={{ color: 'var(--ink-heading)' }}>{m.status === 'live' ? <span style={{ color: 'var(--live)' }}>{m.scoreA}:{m.scoreB}</span> : `${m.scoreA}:${m.scoreB}`}</span>
        {side(b, m.winnerId === m.b)}
      </PlaceLink>
    </li>
  );
}

function Results({ told }: { told: Set<string> }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const list = season.results.filter((m) => !told.has(m.id) && m.a && m.b && !m.forfeit).slice(0, 7);
  if (!list.length) return null;
  return <section><AgateHead to={{ kind: 'schedule' }}>{t('sections.results')}</AgateHead><ul>{list.map((m) => <ResultLine key={m.id} m={m} />)}</ul></section>;
}

function TableAgate() {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const tables = season.tables.slice(0, season.has.divisions ? 2 : 3);
  if (!tables.length || season.has.lan) {
    if (!season.has.lan || !season.lan) return null;
  }
  const rowsOf = (n: number) => (tables.length > 1 ? Math.min(6, n) : Math.min(10, n));
  return (
    <section>
      <AgateHead to={{ kind: 'tables' }}>{season.has.lan ? shared('places.table') : tablesName(season)}</AgateHead>
      {tables.map((x) => (
        <div key={x.group.id} className="mb-3">
          {tables.length > 1 && <PlaceLink to={x.group.place} className="v1-focus block pt-1 text-[14px] font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{x.group.name}</PlaceLink>}
          <ol>
            {x.rows.slice(0, rowsOf(x.rows.length)).map((r) => (
              <li key={r.team.id} style={{ borderBottom: '1px solid var(--line)', background: r.team.id === mine ? 'var(--accent-wash)' : undefined }}>
                <PlaceLink to={r.team.place} className="v1-focus flex items-center gap-2 py-1 hover:bg-[var(--wash)]">
                  <span className="w-5 text-right tabular-nums text-[13px]" style={{ color: 'var(--ink-muted)' }}>{r.place}</span>
                  <TeamCrest team={r.team} size={20} />
                  <span className="flex-1 min-w-0 truncate text-[14px]">{r.team.name}</span>
                  {r.move !== 0 && <span className="text-[11px] tabular-nums" style={{ color: r.move > 0 ? 'var(--win)' : 'var(--loss)' }}>{r.move > 0 ? '▲' : '▼'}{Math.abs(r.move)}</span>}
                  <span className="w-7 text-right tabular-nums text-[13px]" style={{ color: 'var(--ink-muted)' }}>{season.has.lan ? `${r.wins}–${r.losses}` : r.played}</span>
                  {!season.has.lan && <span className="w-8 text-right font-logik-extended-bold tabular-nums text-[15px]" style={{ color: 'var(--ink-title)' }}>{r.points}</span>}
                </PlaceLink>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

function Upcoming({ told }: { told: Set<string> }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const list = season.upcoming.filter((m) => !told.has(m.id) && m.at !== null && m.a && m.b).slice(0, 7);
  if (!list.length) return null;
  let day = '';
  return (
    <section>
      <AgateHead to={{ kind: 'schedule' }}>{t('sections.upcoming')}</AgateHead>
      <ul>
        {list.map((m) => {
          const w = words(m.at!, season.zone);
          const head = w.date !== day ? (day = w.date) : null;
          const a = season.team(m.a);
          const b = season.team(m.b);
          return (
            <li key={m.id} style={{ borderBottom: '1px solid var(--line)' }}>
              {head && <span className="block pt-2 text-[12px] first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{w.weekdayLong} {w.date}</span>}
              <PlaceLink to={m.place} className="v1-focus flex items-center gap-2 py-1.5 hover:bg-[var(--wash)]">
                <span className="w-11 tabular-nums text-[14px] font-bold" style={{ color: 'var(--ink-heading)' }}>{w.time}</span>
                <TeamCrest team={a} size={18} /><span className="min-w-0 truncate text-[14px]">{a?.name ?? shared('common.tbd')}</span>
                <span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>–</span>
                <TeamCrest team={b} size={18} /><span className="min-w-0 truncate text-[14px]">{b?.name ?? shared('common.tbd')}</span>
              </PlaceLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Briefs({ stories, wide }: { stories: Story[]; wide?: boolean }) {
  const t = useTranslations('v1');
  if (!stories.length) return null;
  return (
    <section>
      <h2 className="font-logik-extended-bold text-[18px] sm:text-[20px] pb-1.5 mb-1" style={{ color: 'var(--ink-title)', borderBottom: '2px solid var(--ink-title)' }}>{t('sections.briefs')}</h2>
      <ul className={cn(wide && 'grid sm:grid-cols-2 gap-x-8')}>
        {stories.map((s) => (
          <li key={s.id} style={{ borderBottom: '1px solid var(--line)' }}>
            <PlaceLink to={s.place} data-story className="group v1-focus block py-2">
              <span className={KICK} style={{ color: 'var(--mark)' }}>{s.kicker} </span>
              <span className="text-[14px] font-semibold group-hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}>{s.headline}</span>
            </PlaceLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- the tournament's own band

function Band() {
  const { tournament } = useTournament();
  return (
    <section className="grid gap-6 lg:grid-cols-12 lg:gap-x-10 items-center">
      <div className="lg:col-span-7 max-sm:-mx-4 h-[clamp(200px,28vw,560px)] grid"><HeroMedia className="!h-full !max-h-none !aspect-auto" /></div>
      <div className="lg:col-span-5 min-w-0">
        <h2 className="font-logik-extended-bold text-[clamp(22px,2.4vw,44px)] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{tournament?.heroTitle || tournament?.name}</h2>
        {tournament?.description && <p className="mt-3 text-[15px] sm:text-[17px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
        <HeroButtons className="mt-5" />
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"><SocialLinks size={22} /><Sponsors height={32} /></div>
      </div>
    </section>
  );
}

function Numbers({ told }: { told: Set<string> }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const list = records(season).filter((r) => !told.has(`rec:${r.key}`)).slice(0, 4);
  if (!list.length) return null;
  const pages = statsPages(season).filter((p) => ['rankingi', 'liderzy', 'bohaterowie', 'druzyna-tygodnia', 'elo'].includes(p.id));
  return (
    <section>
      <AgateHead to={{ kind: 'stats' }}>{t('sections.numbers')}</AgateHead>
      <ul className="grid grid-cols-2 lg:grid-cols-4">
        {list.map((r, i) => (
          <li key={r.key} className={cn('min-w-0 py-3', i % 2 === 1 && 'pl-4 max-lg:border-l', i > 0 && 'lg:pl-5 lg:border-l', i < 2 && 'max-lg:border-b')} style={{ borderColor: 'var(--line)' }}>
            <PlaceLink to={r.place} data-story className="group v1-focus block">
              <span className="block text-[13px]" style={{ color: 'var(--ink-muted)' }}>{r.label}</span>
              <span className="block font-logik-extended-bold tabular-nums leading-none text-[clamp(36px,4vw,76px)] transition-transform origin-left group-hover:scale-[1.04]" style={{ color: 'var(--ink-heading)' }}>{r.text}</span>
              <span className="mt-2 flex items-center gap-2 min-w-0"><PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={22} /><span className="truncate text-[14px] font-semibold">{r.name}</span></span>
              {r.heroId > 0 && <span className="block truncate text-[13px]" style={{ color: 'var(--ink-muted)' }}>{heroName(r.heroId)}</span>}
            </PlaceLink>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {pages.map((p) => <PlaceLink key={p.id} to={p.place} className="v1-focus py-1 text-[14px] font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{p.title}</PlaceLink>)}
        <PlaceLink to={{ kind: 'stats' }} className="v1-focus py-1 text-[14px] font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{shared('places.stats')} ›</PlaceLink>
      </p>
    </section>
  );
}


// ---------------------------------------------------------------- imprint

export function Imprint() {
  const t = useTranslations('v1');
  const season = useSeason();
  const persona = usePersona();
  const { tournament } = useTournament();
  const doors: { to: Place; label: string }[] = [
    ...(season.has.cards ? [{ to: { kind: 'cards' } as Place, label: shared('places.cards') }] : []),
    ...(season.has.pickem ? [{ to: { kind: 'pickem' } as Place, label: shared('places.pickem') }] : []),
    ...(season.has.fantasy ? [{ to: { kind: 'fantasy' } as Place, label: shared('places.fantasy') }] : []),
    { to: { kind: 'rules' }, label: shared('places.rules') },
    ...(season.has.prizes ? [{ to: { kind: 'prizes' } as Place, label: shared('places.prizes') }] : []),
    { to: { kind: 'privacy' }, label: shared('places.privacy') },
    ...(season.has.otherEditions ? [{ to: { kind: 'editions' } as Place, label: shared('places.editions') }] : []),
    ...(persona.isCaster ? [{ to: { kind: 'caster' } as Place, label: shared('places.caster') }] : []),
    ...(persona.isOrganizer ? [{ to: { kind: 'admin' } as Place, label: shared('places.admin') }] : []),
  ];
  return (
    <footer className="mt-10 pt-4 pb-6" style={{ borderTop: '3px solid var(--ink-title)' }}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <span className="flex items-center gap-3"><TournamentLogo kind="organizer" height={36} className="rounded-full" /><span className="font-logik-extended-bold text-[15px]" style={{ color: 'var(--ink-title)' }}>{tournament?.name}</span></span>
        <nav aria-label={t('imprint')} className="flex flex-wrap gap-x-6 gap-y-1">
          {doors.map((d) => <PlaceLink key={d.label} to={d.to} className="v1-focus py-1.5 text-[15px] font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}>{d.label}</PlaceLink>)}
        </nav>
        <SocialLinks size={20} className="ml-auto" />
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------- the sheet

export function Front() {
  const { lead, stories, told } = useEdition();
  const season = useSeason();
  const major = stories[0];
  const minors = stories.slice(1, 4);
  const briefs = stories.slice(4).filter((s) => !s.match).slice(0, 6);
  return (
    <div className="v1-sheet pb-28 sm:pb-16">
      <Masthead />
      <div className="v1-gutter">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-0 pt-5 sm:pt-6">
          <div className="lg:col-span-8 2xl:col-span-7 lg:pr-8">
            {lead.kind === 'match' ? <MatchLead lead={lead} /> : lead.kind === 'champion' ? <ChampionLead lead={lead} /> : <RegistrationLead />}
            <div className="hidden lg:block 2xl:hidden mt-8"><Briefs stories={briefs} wide /></div>
          </div>
          <aside className="lg:col-span-4 2xl:col-span-3 lg:pl-8 lg:border-l min-w-0" style={{ borderColor: 'var(--line)' }}>
            <MineColumn />
            {major && <StoryBlock s={major} size="major" />}
            {minors.map((s) => <div key={s.id} className="mt-4 pt-4" style={{ borderTop: '1px solid var(--line)' }}><StoryBlock s={s} size="minor" /></div>)}
          </aside>
          <div className="lg:hidden"><Briefs stories={briefs} /></div>
          <div className="hidden 2xl:block 2xl:col-span-2 2xl:pl-8 2xl:border-l min-w-0" style={{ borderColor: 'var(--line)' }}><Briefs stories={briefs} /></div>
        </div>
        {season.drawn && (
          <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
            <Results told={told} />
            <TableAgate />
            <Upcoming told={told} />
          </div>
        )}
        {lead.kind !== 'registration' && <div className="mt-12"><Band /></div>}
        <div className="mt-12"><Numbers told={new Set(stories.slice(0, 4).map((s) => s.id))} /></div>
        <Imprint />
      </div>
    </div>
  );
}

