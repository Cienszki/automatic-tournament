'use client';

// The caster corner (inside the frame since WP-85), the door to the organizer's panel, the other editions.

import { Check, Circle, CircleCheck, Pencil, Settings } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { lobbyNameFor } from '@/lib/bot/lobby-name';
import { heroName } from '@/lib/stats-lab/heroes';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import { useKept } from '../kept';
import { FitText, Label, LiveDot, PlayerAvatar, TeamCrest, useBox } from '../pieces/basics';
import { PrimaryButton, TwitchIcon } from '../pieces/links';
import { LiveScore } from '../pieces/matches';
import { scoreOf, statsTeam } from '../pieces/team';
import { applyCast, coCasters, mainCaster, seedCasters, type CastAction, type Caster } from '../season/casting';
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

/** The tournament's other casters (FIXTURE: players of the last teams, by rule) and the visitor as a caster. */
function useCasters(): { me: Omit<Caster, 'main'>; others: Omit<Caster, 'main'>[] } {
  const season = useSeason();
  const persona = usePersona();
  return useMemo(() => {
    const me = { id: 'me', name: persona.name ?? '', avatar: persona.avatar, stream: persona.discord ? `twitch.tv/${persona.discord.replace('@', '')}` : null };
    const others = [...season.world.teams].reverse().flatMap((x) => x.players.slice(2, 4)).filter((p) => p.name !== persona.name && p.avatar).slice(0, 2)
      .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, stream: `twitch.tv/${p.slug}` }));
    return { me, others };
  }, [season.world, persona]);
}

/** The lead first, ringed in the accent colour. */
function Faces({ casters }: { casters: Caster[] }) {
  const lead = mainCaster(casters);
  return (
    <span className="flex -space-x-2 shrink-0">
      {[...(lead ? [lead] : []), ...coCasters(casters)].map((c) => (
        <span key={c.id} title={c.main ? c.name : `${c.name} (${t('casting.co')})`} className="rounded-full" style={{ boxShadow: `0 0 0 2px ${c.main ? 'var(--accent)' : 'var(--surface)'}` }}>
          <PlayerAvatar player={c} size={28} />
        </span>
      ))}
    </span>
  );
}

const ACT = 'text-[12px] font-bold uppercase tracking-widest py-2 hover:underline underline-offset-4 disabled:opacity-40';

function Teams({ m, size = 26 }: { m: SeasonMatch; size?: number }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  return (
    <span className="flex items-center gap-2.5 min-w-0 font-logik-extended-bold text-[15px]" style={{ color: 'var(--ink-title)' }}>
      <TeamCrest team={a} size={size} /><span className="flex-1 min-w-0"><FitText text={a?.name ?? ''} max={15} min={10} lines={2} className="leading-tight" /></span>
      <span className="text-[11px] font-normal shrink-0" style={{ color: 'var(--ink-muted)' }}>{t('common.vs')}</span>
      <span className="flex-1 min-w-0 text-right"><FitText text={b?.name ?? ''} max={15} min={10} lines={2} className="leading-tight" /></span><TeamCrest team={b} size={size} />
    </span>
  );
}

/** A caster that is not one of this tournament's: one click asks the organizers. */
function AskToCast() {
  const persona = usePersona();
  const [sent, setSent] = useState(false);
  return (
    <div className="py-16 flex flex-col items-center gap-5 text-center">
      <p className="text-lg">{t('caster.only')}</p>
      {persona.key === 'guest' ? <SignInButtons after={{ kind: 'caster' }} className="justify-center" />
        : sent ? <p style={{ color: 'var(--ink-muted)' }}>{t('casting.asked')}</p>
        : <PrimaryButton onClick={() => setSent(true)}>{t('casting.ask')}</PrimaryButton>}
    </div>
  );
}

/**
 * The caster corner (WP-85), inside the frame: the matches to come with who casts them, where the
 * caster takes a match, joins as a co-caster or gives it up; their own matches with the lobby to
 * look for; and the notes for the chosen match. What the caster changes stays in this browser.
 */
export function CasterScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const nav = useNav();
  const { tournament } = useTournament();
  const { me, others } = useCasters();
  const [changed, setChanged] = useKept<Record<string, Caster[]>>(`nav-casting:${season.world.slug}`, {});
  const [stream, setStream] = useKept<string>(`nav-casting-stream:${season.world.slug}`, me.stream ?? '');
  const [editing, setEditing] = useState(false);
  const [box, size] = useBox<HTMLDivElement>();
  const allowed = persona.isCaster || persona.isOrganizer;
  const list: SeasonMatch[] = [...season.live, ...season.upcoming].filter((m) => m.a && m.b).slice(0, 10);
  const castersOf = (m: SeasonMatch): Caster[] => (changed[m.id] ?? seedCasters(m.id, me, others)).map((c) => (c.id === me.id ? { ...c, stream: stream || null } : c));
  const act = (m: SeasonMatch, action: CastAction) => setChanged({ ...changed, [m.id]: applyCast(castersOf(m), me, action) });
  const mine = list.filter((m) => castersOf(m).some((c) => c.id === me.id));
  const asked = nav.query('match');
  const chosen = list.find((x) => x.slug === asked || x.id === asked) ?? season.match(asked ?? '') ?? mine[0] ?? list[0] ?? season.results[0] ?? null;
  const choose = (m: SeasonMatch) => nav.setQuery({ match: m.slug });
  const a = season.team(chosen?.a);
  const b = season.team(chosen?.b);
  const when = (m: SeasonMatch) => (m.at === null ? t('schedule.toBeSet') : `${words(m.at, season.zone).weekday} ${words(m.at, season.zone).date}, ${words(m.at, season.zone).time}`);
  const wide = size.w >= 1024;
  const league = tournament?.name ?? season.world.bundle.config.name;

  const under = allowed && (
    <p className="flex flex-wrap items-baseline justify-center gap-x-6 gap-y-1 mt-2 text-[14px]" style={{ color: 'var(--ink-muted)' }}>
      <span>{t('casting.count', { n: mine.length, all: list.length })}</span>
      <span className="inline-flex items-baseline gap-2">
        {t('casting.stream')}
        {editing ? (
          <input autoFocus value={stream} onChange={(e) => setStream(e.target.value)} onBlur={() => setEditing(false)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditing(false); }}
            aria-label={t('casting.stream')} maxLength={200} className="bg-transparent outline-none border-b-2 font-bold min-w-[14ch]" style={{ borderColor: 'var(--accent)', color: 'var(--ink)' }} />
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>
            <TwitchIcon width={14} height={14} />{stream || t('casting.streamAdd')}<Pencil className="w-3.5 h-3.5 opacity-60" aria-hidden />
          </button>
        )}
      </span>
    </p>
  );

  return (
    <Screen {...props} heading={t('places.caster')} under={under}>
      {!allowed ? <AskToCast /> : (
        <div ref={box}>
          <div className={cn('grid gap-x-14 gap-y-10 pt-4', wide ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]' : 'grid-cols-1')}>
            <section className="min-w-0">
              <Label>{t('casting.mine')}</Label>
              {!mine.length ? <p className="py-2 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('casting.noneMine')}</p> : (
                <ul>
                  {mine.map((m) => {
                    const cs = castersOf(m);
                    const lead = mainCaster(cs)!;
                    const leading = lead.id === me.id;
                    const rest = cs.filter((c) => c.id !== me.id);
                    const x = season.team(m.a);
                    const y = season.team(m.b);
                    return (
                      <li key={m.id} className="py-4" style={{ borderBottom: '1px solid var(--line)', boxShadow: chosen?.id === m.id ? 'inset 3px 0 0 var(--accent)' : undefined }}>
                        <div className="flex flex-wrap items-center gap-x-4 px-2">
                          <span className="text-[12px] uppercase tracking-[0.14em] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{when(m)} · <span style={{ color: 'var(--mark)' }}>{t(leading ? 'casting.lead' : 'casting.co')}</span></span>
                          <span className="ml-auto flex items-center gap-5">
                            <button type="button" onClick={() => choose(m)} className={ACT} style={{ color: 'var(--mark)' }}>{t('casting.prepare')}</button>
                            <button type="button" onClick={() => act(m, 'drop')} className={ACT} style={{ color: 'var(--ink-muted)' }}>{t('casting.drop')}</button>
                          </span>
                        </div>
                        <div className="mt-1 px-2"><Teams m={m} /></div>
                        <p className="mt-2 px-2 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('casting.lobby', { name: lobbyNameFor(league, x ? { name: x.name, tag: x.tag ?? undefined } : null, y ? { name: y.name, tag: y.tag ?? undefined } : null) })}</p>
                        {!leading && <p className="mt-1 px-2 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('casting.leads', { name: lead.name })}{lead.stream && <> · <span style={{ color: 'var(--ink-heading)' }}>{lead.stream}</span></>}</p>}
                        {leading && rest.length > 0 && (
                          <p className="mt-1 px-2 flex flex-wrap items-center gap-x-4 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                            {t('casting.co')}:{rest.map((c) => <span key={c.id} className="inline-flex items-center gap-2"><b style={{ color: 'var(--ink-heading)' }}>{c.name}</b><button type="button" onClick={() => act(m, { main: c.id })} className={ACT} style={{ color: 'var(--mark)' }}>{t('casting.handOver')}</button></span>)}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <section className="min-w-0">
              <Label>{t('casting.upcoming')}</Label>
              {!list.length ? <p className="py-2 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('casting.none')}</p> : (
                <ul>
                  {list.map((m) => {
                    const cs = castersOf(m);
                    const mineHere = cs.find((c) => c.id === me.id);
                    return (
                      <li key={m.id} className="flex flex-wrap lg:flex-nowrap items-center gap-x-4 gap-y-1.5 py-2.5 px-2" style={{ borderBottom: '1px solid var(--line)', boxShadow: chosen?.id === m.id ? 'inset 3px 0 0 var(--accent)' : undefined }}>
                        <span className="w-[112px] shrink-0 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{m.status === 'live' ? <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--live)' }}><LiveDot />{t('common.live')}</span> : when(m)}</span>
                        <button type="button" onClick={() => choose(m)} className="order-last lg:order-none basis-full lg:basis-auto lg:flex-1 min-w-0 text-left hover:underline underline-offset-4"><Teams m={m} size={24} /></button>
                        <span className="ml-auto lg:ml-0">{cs.length ? <Faces casters={cs} /> : <span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>{t('casting.free')}</span>}</span>
                        <span className="w-[128px] shrink-0 text-right whitespace-nowrap">
                          {mineHere ? <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-widest" style={{ color: 'var(--mark)' }}><Check className="w-3.5 h-3.5" aria-hidden />{t(mineHere.main ? 'casting.lead' : 'casting.co')}</span>
                            : <button type="button" onClick={() => act(m, 'take')} className={cn(ACT, 'px-3 border')} style={{ color: 'var(--ink-heading)', borderColor: cs.length ? 'var(--line-strong)' : 'var(--accent)' }}>{t(cs.length ? 'casting.join' : 'casting.take')}</button>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {chosen && a && b && (
            <section className="mt-12">
              <Label right={matchContext(season, chosen)}>{t('casting.preparing')}</Label>
              <VersusBand a={a} b={b} />
              <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 py-4 text-[15px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                {chosen.status === 'live' ? <LiveScore match={chosen} /> : <span>{when(chosen)}</span>}
                <span>{t('common.bo', { n: chosen.bestOf })}</span>
                {mainCaster(castersOf(chosen)) && <span>{t('casting.leads', { name: mainCaster(castersOf(chosen))!.name })}</span>}
              </p>
              <Lanes a={a} b={b} />
              <ul className="grid gap-x-12 gap-y-1 py-6 md:grid-cols-2 xl:grid-cols-3">{talkingPoints(season, a, b).map((x) => <Point key={x} text={x} />)}</ul>
            </section>
          )}
        </div>
      )}
    </Screen>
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
