'use client';

// A match: what it is, who plays, and, as far as it has gone, its games with both line-ups. A live
// match shows its running game and where to watch; an upcoming one both teams and the preparation.

import { ArrowRightLeft, CalendarPlus, ChevronDown, ClipboardList, ExternalLink, Gavel, Mic } from 'lucide-react';
import React, { useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import type { GameX, Perf } from '@/features/stats/domain/derive';
import { useNow, useSeason } from '../context';
import { PlaceLink } from '../nav';
import { HeroIcon, HeroWide, Label, LiveBadge, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { nickKey, penaltiesOf, proposalOf, reservesOf, standinsOf, type Standin } from '../fixtures/schedule';
import { mmrOf } from '../fixtures/teams';
import { streamHref, useCastable, useCastersOf } from '../pieces/casters';
import { clockText, Countdown, MatchRow, Name, useLiveGame, useSideName } from '../pieces/matches';
import { TwitchIcon } from '../pieces/links';
import type { SeasonMatch } from '../season/season';
import { HOUR, words } from '../season/time';
import { ROLES, type Player, type Team } from '../season/world';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';
import { matchContext } from '../season/rounds';

export { matchContext };

function TeamSide({ m, side, right }: { m: SeasonMatch; side: 'a' | 'b'; right?: boolean }) {
  const season = useSeason();
  const { team, text } = useSideName(m, side);
  const lost = m.status === 'done' && m.winnerId !== null && m.winnerId !== m[side];
  const rec = team ? season.recordOfTeam(team.id) : null;
  const body = (
    <span className={cn('flex flex-col items-center gap-2 min-w-0 md:flex-row md:gap-5', right && 'md:flex-row-reverse md:text-right')} style={{ opacity: lost ? 0.55 : 1 }}>
      <TeamCrest team={team} size={84} className="max-md:!w-14 max-md:!h-14" />
      <span className={cn('min-w-0 w-full flex-1 text-center', right ? 'md:text-right' : 'md:text-left')}>
        <Name text={text} max={34} className="font-logik-extended-bold uppercase" style={{ color: m.status === 'done' && m.winnerId && m.winnerId === m[side] ? 'var(--mark)' : lost ? 'var(--ink-muted)' : 'var(--ink-title)' }} />
        {rec && (rec.w + rec.d + rec.l > 0) && <span className="block text-[13px] tabular-nums mt-1" style={{ color: 'var(--ink-muted)' }}>{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`}</span>}
      </span>
    </span>
  );
  return team ? <PlaceLink to={team.place} className="min-w-0 hover:opacity-90">{body}</PlaceLink> : <span className="min-w-0">{body}</span>;
}

/** `context={false}`: without the line of where the match stands and its live state, for a frame that shows them itself. */
function Head({ m, context }: { m: SeasonMatch; context: boolean }) {
  const season = useSeason();
  const game = useLiveGame(m);
  const w = m.at === null ? null : words(m.at, season.zone);
  const digit = (side: 'a' | 'b') => (m.status !== 'done' || !m.winnerId ? 'var(--ink-title)' : m.winnerId === m[side] ? 'var(--mark)' : 'var(--ink-muted)');
  return (
    <header className="relative py-5 sm:py-8">
      {context && <p className="text-center text-[13px] mb-4" style={{ color: 'var(--ink-muted)' }}>{[matchContext(season, m), t('common.bo', { n: m.bestOf })].filter(Boolean).join(' · ')}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-8">
        <TeamSide m={m} side="a" right />
        <div className="text-center">
          {m.scoreA !== null ? <div className="font-logik-extended-bold tabular-nums leading-none text-4xl sm:text-6xl whitespace-nowrap"><span style={{ color: digit('a') }}>{m.scoreA}</span><span className="mx-1.5 sm:mx-3" style={{ color: 'var(--ink-muted)' }}>:</span><span style={{ color: digit('b') }}>{m.scoreB}</span></div>
            : m.at !== null && m.status === 'upcoming' ? <div className="font-logik-extended-bold text-xl sm:text-4xl leading-none" style={{ color: 'var(--ink-title)' }}><Countdown to={m.at} /></div>
              : <div className="text-2xl" style={{ color: 'var(--ink-muted)' }}>{t('common.vs')}</div>}
          <div className="mt-2 text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {m.status === 'live' ? (context ? <LiveBadge>{game ? t('match.game', { n: game.number }) : t('common.live')}</LiveBadge> : null) : w ? <>{w.weekday} {w.date}, {w.time}</> : m.status === 'done' ? '' : m.deadline ? t('schedule.until', { date: words(m.deadline, season.zone).date }) : t('schedule.toBeSet')}
          </div>
          {m.forfeit && <div className="mt-1 text-[13px] font-bold" style={{ color: 'var(--ink-muted)' }}>{t('common.walkover')}</div>}
        </div>
        <TeamSide m={m} side="b" />
      </div>
    </header>
  );
}

/** A ready event in the visitor's own Google Calendar, two hours long. */
function calendarUrl(m: SeasonMatch, title: string, where: string | null): string {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(m.at!)}/${stamp(m.at! + 2 * HOUR)}`, ...(where ? { location: where } : {}) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const ACTION = 'inline-flex items-center gap-2 py-1.5 font-bold hover:underline underline-offset-4 outline-none focus-visible:ring-2 ring-[var(--accent)] rounded-sm';

/** What a visitor can do now: watch, put it in a calendar, prepare the draft, cast. */
function Watch({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const { tournament } = useTournament();
  const castable = useCastable();
  const lead = useCastersOf()(m).find((c) => c.main)?.stream ?? null;
  const cast = castable(m);
  const stream = lead ? streamHref(lead) : tournament?.twitchUrl ?? null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const title = t('match.calendarTitle', { tournament: tournament?.name ?? '', a: a?.name ?? t('common.tbd'), b: b?.name ?? t('common.tbd') });
  const heading = { color: 'var(--ink-heading)' };
  return (
    <div className="flex flex-wrap justify-center gap-x-7 gap-y-1 text-[15px]">
      {m.status === 'live' && stream && <a href={stream} target="_blank" rel="noopener noreferrer" className={ACTION} style={heading}><TwitchIcon width={18} height={18} />{t('match.watch')}</a>}
      {m.status === 'upcoming' && m.at !== null && <a href={calendarUrl(m, title, stream)} target="_blank" rel="noopener noreferrer" className={ACTION} style={heading}><CalendarPlus className="w-4 h-4" aria-hidden />{t('match.calendar')}</a>}
      {a && b && m.status !== 'done' && <PlaceLink to={{ kind: 'prep', pair: [a.slug, b.slug] }} className={ACTION} style={heading}><ClipboardList className="w-4 h-4" aria-hidden />{t('schedule.prep')}</PlaceLink>}
      {cast && <PlaceLink to={{ kind: 'caster' }} query={{ match: m.slug }} className={ACTION} style={{ color: cast === 'claim' ? 'var(--mark)' : 'var(--ink-heading)' }}><Mic className="w-4 h-4" aria-hidden />{t(cast === 'claim' ? 'match.cast' : 'places.caster')}</PlaceLink>}
    </div>
  );
}

/** Who casts it: faces and names, each a link to their stream; the one whose stream is the match's comes first, with the mark. */
function Casters({ m }: { m: SeasonMatch }) {
  const casters = useCastersOf()(m);
  if (!casters.length) return null;
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px]" aria-label={t('schedule.cast', { names: '' }).replace(': ', '')}>
      <li aria-hidden><Mic className="w-4 h-4" style={{ color: 'var(--ink-muted)' }} /></li>
      {casters.map((c) => {
        const inner = <><PlayerAvatar player={{ name: c.name, avatar: c.avatar }} size={c.main ? 30 : 24} /><span className={cn(c.main && 'font-bold')}>{c.name}</span>{c.main && c.stream && <TwitchIcon width={14} height={14} />}</>;
        const cls = 'inline-flex items-center gap-2';
        const style = { color: c.main ? 'var(--ink)' : 'var(--ink-muted)' };
        return <li key={c.id}>{c.stream ? <a href={streamHref(c.stream)} target="_blank" rel="noopener noreferrer" title={c.main ? t('match.leads') : undefined} className={cn(cls, 'hover:underline underline-offset-4')} style={style}>{inner}</a> : <span className={cls} style={style}>{inner}</span>}</li>;
      })}
    </ul>
  );
}

/** "gra 1", "gry 1, 2", "cała seria". */
const scopeText = (games: readonly number[]): string => (games.length ? t('match.games', { n: games.length, list: games.join(', ') }) : t('match.series'));

/** What the teams must know before the draft: a proposed new time, a draft penalty. */
function Notices({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const moved = proposalOf(m);
  const penalties = penaltiesOf(m);
  if (moved === null && !penalties.length) return null;
  const w = moved === null ? null : words(moved, season.zone);
  return (
    <div className="flex flex-col items-center gap-1.5 text-center text-[14px]">
      {w && <p style={{ color: 'var(--ink-heading)' }}>{t('match.proposed', { when: `${w.weekday} ${w.date}, ${w.time}` })}</p>}
      {penalties.map((p) => (
        <p key={p.teamId} className="inline-flex items-start justify-center gap-2">
          <Gavel className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--ink-heading)' }} aria-hidden />
          <span>{t('match.penalty', { team: season.team(p.teamId)?.name ?? '', n: p.seconds, scope: scopeText(p.games) })} <span style={{ color: 'var(--ink-muted)' }}>{t(`match.penaltyWhy.${p.reason}`)}</span></span>
        </p>
      ))}
    </div>
  );
}

/** The game that is on: clock, kills, gold. */
function LiveGamePanel({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const game = useLiveGame(m);
  if (!game) return null;
  const aRadiant = game.radiantId === m.a;
  const kills = aRadiant ? [game.radiantKills, game.direKills] : [game.direKills, game.radiantKills];
  const lead = aRadiant ? game.goldLead : -game.goldLead;
  const share = Math.max(8, Math.min(92, 50 + lead / 500));
  const ahead = season.team(lead > 0 ? m.a : m.b);
  return (
    <section className="mx-auto max-w-2xl mb-8" aria-live="off">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <span className="text-right font-logik-extended-bold tabular-nums text-3xl" style={{ color: 'var(--ink-heading)' }}>{kills[0]}</span>
        <span className="tabular-nums text-lg" style={{ color: 'var(--ink-muted)' }}>{clockText(game.clock)}</span>
        <span className="font-logik-extended-bold tabular-nums text-3xl" style={{ color: 'var(--ink-heading)' }}>{kills[1]}</span>
      </div>
      <div className="mt-3 h-1.5 flex overflow-hidden" style={{ background: 'var(--line)' }}><span className="h-full transition-[width] duration-1000" style={{ width: `${share}%`, background: 'var(--accent)' }} /></div>
      {Math.abs(lead) > 400 && ahead && <p className="mt-2 text-center text-[14px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('match.gold', { team: ahead.name, n: (Math.abs(lead) / 1000).toFixed(1) })}</p>}
    </section>
  );
}

const roleIndex = (p: Perf) => { const i = ROLES.indexOf(p.player?.role as (typeof ROLES)[number]); return i < 0 ? 9 : i; };
const num = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

function Lineup({ game, teamId, standins, reverse }: { game: GameX; teamId: string; standins: readonly Standin[]; reverse?: boolean }) {
  const season = useSeason();
  const rows = game.perfs.filter((p) => p.tid === teamId).sort((a, b) => roleIndex(a) - roleIndex(b));
  const team = season.team(teamId);
  const won = game.winnerId === teamId;
  const picked = new Set(rows.map((r) => r.heroId));
  const bans = game.pb.filter(([hero, pick, side]) => !pick && side === (game.radiant === teamId ? 0 : 1) && !picked.has(hero)).map(([hero]) => hero);
  return (
    <div className="min-w-0">
      <div className={cn('flex items-center gap-2 py-1.5', reverse && 'lg:flex-row-reverse')} style={{ borderBottom: `2px solid ${won ? 'var(--accent)' : 'var(--line)'}` }}>
        <TeamCrest team={team} size={20} /><span className="min-w-0 truncate font-bold text-[14px]">{team?.name}</span>
        <span className={cn('text-[12px]', reverse ? 'ml-auto lg:ml-0 lg:mr-auto' : 'ml-auto')} style={{ color: 'var(--ink-muted)' }}>{game.radiant === teamId ? 'Radiant' : 'Dire'}</span>
      </div>
      <ul>
        {rows.map((p) => {
          const player = season.world.playerById.get(p.pid);
          const name = p.player?.name ?? t('match.unknown');
          const standin = standins.find((x) => x.teamId === teamId && nickKey(x.name) === nickKey(name));
          const known = player ?? standin?.player;
          const mmr = known ? mmrOf(season.world, known) : null;
          return (
            <li key={p.pid} className="flex items-center gap-2.5 py-1.5 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}>
              <HeroWide heroId={p.heroId} width={48} />
              <span className="flex-1 min-w-0">
                {player ? <PlaceLink to={player.place} className="block truncate font-semibold hover:underline underline-offset-4">{name}</PlaceLink> : <span className="block truncate font-semibold">{name}</span>}
                <span className="block truncate text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                  {standin?.replaced && <span style={{ color: 'var(--ink-heading)' }}>{t('match.replaces', { name: standin.replaced })} · </span>}{[p.heroId > 0 ? heroName(p.heroId) : null, mmr ? t('common.mmr', { n: mmr }) : null].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="tabular-nums font-bold whitespace-nowrap">{p.kills}/{p.deaths}/{p.assists}</span>
              <span className="hidden sm:inline w-14 text-right tabular-nums text-[12px]" style={{ color: 'var(--ink-muted)' }}>{p.gpm} GPM</span>
              <span className="hidden md:inline w-12 text-right tabular-nums text-[12px]" style={{ color: 'var(--ink-muted)' }}>{num(p.netWorth)}</span>
            </li>
          );
        })}
      </ul>
      {bans.length > 0 && <div className={cn('flex flex-wrap items-center gap-1 pt-2', reverse && 'lg:justify-end')} aria-label={t('match.bans')}>{bans.map((h, i) => <HeroIcon key={`${h}-${i}`} heroId={h} size={22} className="opacity-45 grayscale" />)}</div>}
    </div>
  );
}

function Game({ game, m, n, standins, open: first }: { game: GameX; m: SeasonMatch; n: number; standins: readonly Standin[]; open: boolean }) {
  const season = useSeason();
  const [open, setOpen] = useState(first);
  const winner = season.team(game.winnerId);
  const aRadiant = game.radiant === m.a;
  const kills = aRadiant ? [game.radiantKills, game.direKills] : [game.direKills, game.radiantKills];
  return (
    <section style={{ borderTop: '1px solid var(--line)' }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 py-3 text-left hover:bg-[var(--wash)]">
        <span className="font-logik-extended-bold text-[15px] whitespace-nowrap" style={{ color: 'var(--ink-title)' }}>{t('match.game', { n })}</span>
        <TeamCrest team={winner} size={22} alt={winner?.name} />
        <span className="text-[13px] whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{t('match.kills')} <span className="font-logik-extended-bold tabular-nums text-[15px]"><span style={{ color: game.winnerId === m.a ? 'var(--mark)' : 'var(--ink)' }}>{kills[0]}</span>:<span style={{ color: game.winnerId === m.b ? 'var(--mark)' : 'var(--ink)' }}>{kills[1]}</span></span></span>
        <span className="text-[13px] whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{t('match.duration')} <span className="tabular-nums" style={{ color: 'var(--ink)' }}>{clockText(game.duration)}</span></span>
        {game.mvp?.player && <span className="hidden sm:inline-flex items-center gap-1.5 ml-auto min-w-0 text-[13px]" style={{ color: 'var(--ink-muted)' }}><PlayerAvatar player={{ name: game.mvp.player.name, avatar: game.mvp.player.avatar }} size={20} /><span className="truncate">MVP {game.mvp.player.name}</span></span>}
        <ChevronDown className={cn('w-4 h-4 shrink-0 transition-transform max-sm:ml-auto', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <div className="grid gap-x-10 gap-y-5 pb-5 lg:grid-cols-2 nav-in"><Lineup game={game} teamId={m.a!} standins={standins} /><Lineup game={game} teamId={m.b!} standins={standins} reverse />
        {/^\d{8,}$/.test(game.id) && <a href={`https://www.opendota.com/matches/${game.id}`} target="_blank" rel="noopener noreferrer" className="lg:col-span-2 justify-self-center inline-flex items-center gap-1.5 text-[13px] hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>OpenDota<ExternalLink className="w-3.5 h-3.5" aria-hidden /></a>}
      </div>}
    </section>
  );
}

/** One person of a line-up: face, name, role and MMR, and their usual heroes. `note`: whom they stand in for. */
function Person({ p, name, note, role, reverse, inset }: { p: Player | null; name: string; note?: string; role: string | null; reverse?: boolean; inset?: boolean }) {
  const season = useSeason();
  const heroes = (p && season.hasStats ? season.model.playerById.get(p.id)?.heroes : null) ?? [];
  const mmr = p ? mmrOf(season.world, p) : null;
  const facts = [role, mmr ? t('common.mmr', { n: mmr }) : null].filter(Boolean).join(' · ');
  const inner = (
    <>
      {note && <ArrowRightLeft className="w-4 h-4 shrink-0" style={{ color: 'var(--ink-heading)' }} aria-hidden />}
      <PlayerAvatar player={{ name, avatar: p?.avatar ?? null }} size={32} />
      <span className="flex-1 min-w-0">
        <span className="block truncate font-semibold">{name}{note && <span className="font-normal" style={{ color: 'var(--ink-heading)' }}> {note}</span>}</span>
        <span className="block truncate text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{facts}</span>
      </span>
      <span className={cn('flex gap-1 shrink-0', reverse && 'flex-row-reverse')}>{heroes.slice(0, 3).map((h) => <HeroWide key={h.heroId} heroId={h.heroId} width={38} />)}</span>
    </>
  );
  const cls = cn('flex items-center gap-3 py-1.5', inset && 'pl-6');
  return <li style={{ borderBottom: '1px solid var(--line)' }}>{p ? <PlaceLink to={p.place} className={cn(cls, 'hover:bg-[var(--wash)]')}>{inner}</PlaceLink> : <span className={cls}>{inner}</span>}</li>;
}

/** A team before the match: its five with the stand-ins in their places (for one game: under the player), then the substitutes. */
function TeamPreview({ team, standins, reverse }: { team: Team; standins: readonly Standin[]; reverse?: boolean }) {
  const season = useSeason();
  const reserves = reservesOf(season.world, team).filter((r) => !standins.some((s) => nickKey(s.name) === nickKey(r.name)));
  const five = team.players.filter((p) => !p.substitute).slice(0, 6);
  return (
    <div className="min-w-0">
      <Label>{team.name}</Label>
      <ul>
        {five.map((p) => {
          const s = standins.find((x) => x.replaced && nickKey(x.replaced) === nickKey(p.name));
          if (!s) return <Person key={p.id} p={p} name={p.name} role={p.role} reverse={reverse} />;
          const whole = !s.games.length;
          const by = <Person key={`${p.id}-s`} p={s.player} name={s.name} role={p.role} reverse={reverse} inset={!whole} note={whole ? t('match.replaces', { name: p.name }) : scopeText(s.games)} />;
          return whole ? by : <React.Fragment key={p.id}><Person p={p} name={p.name} role={p.role} reverse={reverse} />{by}</React.Fragment>;
        })}
      </ul>
      {reserves.length > 0 && (
        <p className="pt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
          {t('match.reserves')}
          {reserves.map(({ name, player }) => {
            const mmr = player ? mmrOf(season.world, player) : null;
            const inner = <><PlayerAvatar player={{ name, avatar: player?.avatar ?? null }} size={22} />{name}{mmr ? <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('common.mmr', { n: mmr })}</span> : null}</>;
            const cls = 'inline-flex items-center gap-1.5';
            return player ? <PlaceLink key={name} to={player.place} className={cn(cls, 'hover:underline underline-offset-4')} style={{ color: 'var(--ink)' }}>{inner}</PlaceLink> : <span key={name} className={cls} style={{ color: 'var(--ink)' }}>{inner}</span>;
          })}
        </p>
      )}
    </div>
  );
}

function Preview({ m, standins }: { m: SeasonMatch; standins: readonly Standin[] }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  if (!a || !b) return <p className="text-center py-8" style={{ color: 'var(--ink-muted)' }}>{t('match.teamsUnknown')}</p>;
  const met = season.h2h(a.id, b.id).filter((x) => x.id !== m.id && x.status === 'done');
  return (
    <>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2"><TeamPreview team={a} standins={standins.filter((s) => s.teamId === a.id)} /><TeamPreview team={b} standins={standins.filter((s) => s.teamId === b.id)} reverse /></div>
      {met.length > 0 && <div className="mt-8"><Label>{t('match.h2h')}</Label>{met.map((x) => <MatchRow key={x.id} match={x} />)}</div>}
    </>
  );
}

/** `context={false}`: the frame shows where the match stands and whether it is live (a match's sheet). */
export function MatchScreen({ id, context = true, ...props }: ScreenProps & { id: string; context?: boolean }) {
  const season = useSeason();
  useNow(60_000);
  const m = season.match(id);
  if (!m) return <NotFoundScreen {...props} />;
  const games = m.games.length && season.hasStats ? season.model.games.filter((g) => g.matchId === m.id).sort((x, y) => x.start - y.start) : [];
  const standins = standinsOf(season.world, m, games.map((g) => g.perfs.filter((p) => p.tid === m.a || p.tid === m.b).map((p) => p.player?.name ?? '')));
  const preview = m.status === 'upcoming' || (m.status === 'live' && !games.length);
  return (
    <Screen {...props} title={false}>
      <div className="mx-auto max-w-5xl">
        <h1 data-screen-title tabIndex={-1} className="sr-only">{`${season.team(m.a)?.name ?? t('common.tbd')} – ${season.team(m.b)?.name ?? t('common.tbd')}`}</h1>
        <Head m={m} context={context} />
        <div className="flex flex-col gap-4 pb-7 empty:hidden"><Watch m={m} /><Casters m={m} /><Notices m={m} /></div>
        {m.status === 'live' && <LiveGamePanel m={m} />}
        {[...games].reverse().map((g) => { const n = games.indexOf(g) + 1; return <Game key={g.id} game={g} m={m} n={n} standins={standins} open={n === games.length} />; })}
        {m.status === 'done' && !games.length && <p className="text-center py-8" style={{ color: 'var(--ink-muted)' }}>{t(m.forfeit ? 'match.forfeited' : 'match.noGames')}</p>}
        {standins.length > 0 && !preview && (
          <section className="pt-7">
            <Label>{t('match.standins')}</Label>
            <ul className="flex flex-wrap gap-x-8 gap-y-2 text-[14px]">
              {standins.map((s) => (
                <li key={`${s.teamId}${s.name}`} className="inline-flex items-center gap-2">
                  <TeamCrest team={season.team(s.teamId)} size={20} alt={season.team(s.teamId)?.name} />
                  <span><span className="font-semibold">{s.name}</span> {s.replaced && t('match.replaces', { name: s.replaced })}<span style={{ color: 'var(--ink-muted)' }}>, {scopeText(s.games)}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {preview && <Preview m={m} standins={standins} />}
      </div>
    </Screen>
  );
}
