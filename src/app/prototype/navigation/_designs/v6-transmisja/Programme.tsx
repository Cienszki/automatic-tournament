'use client';

// The programme: Start as a broadcast. Scenes composed for the whole frame, chosen by the moment of
// the season, each with the name and line its lower third carries and the place a cut opens.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { heroName, heroRender } from '@/lib/stats-lab/heroes';
import { useTournament } from '@/context/TournamentContext';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { FitText, LiveDot, PlayerAvatar, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { clockText, Countdown, useLiveGame } from '../../_shared/pieces/matches';
import { TeamColor } from '../../_shared/pieces/team';
import { newestRecord, recordOf, topPlayers } from '../../_shared/season/numbers';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { Bracket } from '../../_shared/screens/BracketScreens';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { whenText } from './order';

export interface Scene { id: string; name: string; line: string | null; to: Place | null; seconds: number; node: React.ReactNode }

const name = (team: Team | null | undefined) => team?.name ?? shared('common.tbd');

/** A scene's stage: the frame minus the bug above and the lower third below. */
function Stage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('tm-stage absolute inset-0', className)}>{children}</div>;
}

function HeroScene() {
  const { tournament } = useTournament();
  return (
    <Stage className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] max-lg:grid-rows-[minmax(0,1fr)_auto] gap-x-12 items-center">
      <div className="tm-in-up h-full min-h-0 grid place-items-center"><HeroMedia /></div>
      <div className="tm-in-right min-w-0 pb-2">
        <h2 className="font-logik-extended-bold uppercase leading-[1.02] text-[clamp(22px,3.2vw,52px)] [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{tournament?.heroTitle || tournament?.name}</h2>
        {tournament?.description && <p className="mt-3 max-w-[56ch] text-[clamp(14px,1.05vw,17px)] leading-relaxed max-lg:line-clamp-3" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
        <HeroButtons className="mt-5" />
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><SocialLinks size={22} className="-ml-1.5" /><Sponsors height={30} /></div>
      </div>
    </Stage>
  );
}

function Side({ team, right }: { team: Team | null; right?: boolean }) {
  const season = useSeason();
  const rec = team ? season.recordOfTeam(team.id) : null;
  const body = (
    <div className={cn('relative h-full flex flex-col items-center justify-center gap-4 px-[4%]', right ? 'tm-in-right' : 'tm-in-left')}>
      <TeamCrest team={team} size={300} className="tm-crest !w-[clamp(96px,30vh,300px)] !h-[clamp(96px,30vh,300px)] drop-shadow-[0_18px_40px_rgba(0,0,0,.55)]" />
      <div className="w-full max-w-[520px] text-center max-[699px]:text-left max-[699px]:flex-1 max-[699px]:min-w-0"><FitText text={name(team)} max={54} min={18} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></div>
      {rec && rec.w + rec.l + rec.d > 0 && <span className="tabular-nums text-[15px]" style={{ color: 'var(--ink-muted)' }}>{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`}</span>}
    </div>
  );
  const cls = cn('tm-vs-side h-full min-w-0', right && 'tm-vs-side-b');
  return team ? <TeamColor team={team} className={cls}>{body}</TeamColor> : <div className={cls}>{body}</div>;
}

function VersusScene({ m }: { m: SeasonMatch }) {
  const t = useTranslations('v6');
  const season = useSeason();
  const now = useNow(1000);
  const game = useLiveGame(m);
  const a = season.team(m.a);
  const b = season.team(m.b);
  const live = m.status === 'live';
  return (
    <Stage className="!p-0">
      <div className="absolute inset-0 overflow-hidden" aria-hidden>
        {a && <TeamColor team={a} className="tm-half tm-half-a" ><span /></TeamColor>}
        {b && <TeamColor team={b} className="tm-half tm-half-b"><span /></TeamColor>}
      </div>
      <PlaceLink to={m.place} className="tm-vs tm-stage-pad absolute inset-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center outline-none">
        <Side team={a} />
        <div className="tm-in-zoom text-center px-2">
          {m.scoreA !== null ? <div className="font-logik-extended-bold tabular-nums leading-none text-[clamp(56px,10vw,160px)]" style={{ color: 'var(--ink-title)' }}>{m.scoreA}<span style={{ color: 'var(--ink-muted)' }}>:</span>{m.scoreB}</div>
            : <div className="font-logik-extended-bold leading-none text-[clamp(40px,6vw,96px)]" style={{ color: 'var(--ink-title)' }}>{m.at !== null ? words(m.at, season.zone).time : t('vs')}</div>}
          <div className="mt-3 text-[clamp(13px,1.1vw,17px)] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {live && game ? `${shared('match.game', { n: game.number })} · ${clockText(game.clock)} · ${t('lines.bo', { n: m.bestOf })}` : m.at !== null && m.status === 'upcoming' ? <>{whenText(t, season, m.at, now)} · <Countdown to={m.at} /></> : t('lines.bo', { n: m.bestOf })}
          </div>
        </div>
        <Side team={b} right />
      </PlaceLink>
    </Stage>
  );
}

function ResultStrap({ m, i }: { m: SeasonMatch; i: number }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  const wonA = m.winnerId === m.a;
  return (
    <PlaceLink to={m.place} className="tm-strap tm-in-left grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch" style={{ animationDelay: `${i * 70}ms` }}>
      <span className="flex items-center justify-end gap-3 px-4 min-w-0" style={{ opacity: wonA ? 1 : 0.6 }}><span className="truncate font-logik-extended-bold uppercase text-[clamp(13px,1.15vw,19px)]">{name(a)}</span><TeamCrest team={a} size={36} /></span>
      <span className="tm-score grid place-items-center px-5 font-logik-extended-bold tabular-nums text-[clamp(18px,1.6vw,26px)]">{m.scoreA}:{m.scoreB}</span>
      <span className="flex items-center gap-3 px-4 min-w-0" style={{ opacity: wonA ? 0.6 : 1 }}><TeamCrest team={b} size={36} /><span className="truncate font-logik-extended-bold uppercase text-[clamp(13px,1.15vw,19px)]">{name(b)}</span></span>
    </PlaceLink>
  );
}

function ResultsScene() {
  const season = useSeason();
  const list = season.lastResults(6);
  return <Stage className="flex flex-col justify-center"><div className="mx-auto w-full max-w-[1100px] grid gap-2">{list.map((m, i) => <ResultStrap key={m.id} m={m} i={i} />)}</div></Stage>;
}

/** The standings as straps; `all`: every row and every group (the Tabela place), the rows as tall as the frame allows. */
export function TableScene({ all }: { all?: boolean }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const tables = season.tables.slice(0, box.w > 900 ? 3 : all ? 3 : 1);
  const longest = Math.max(1, ...tables.map((x) => x.rows.length));
  const rows = all ? longest : Math.max(4, Math.min(10, Math.floor((box.h - 40) / 46)));
  // The Tabela place: rows as tall as the frame allows, so a short table still fills it.
  const rowH = all && box.h && box.w >= 700 ? Math.max(38, Math.min(76, Math.floor((box.h - 60) / rows) - 4)) : 42;
  return (
    <Stage>
      <div ref={ref} className={cn('h-full grid gap-8', box.w < 700 ? 'content-start overflow-y-auto nav-noscroll' : 'content-center')} style={{ gridTemplateColumns: `repeat(${box.w < 700 ? 1 : tables.length || 1}, minmax(0, 1fr))` }}>
        {tables.map((x, n) => (
          <section key={x.group.id} className={cn('min-w-0 w-full mx-auto', tables.length === 1 ? 'max-w-[980px]' : 'max-w-[620px]')}>
            {season.tables.length > 1 && <PlaceLink to={x.group.place} className="tm-tag tm-in-left inline-block mb-2 px-3 py-1 font-logik-extended-bold uppercase text-[13px] tracking-wider">{x.group.name}</PlaceLink>}
            <ol className="grid gap-1">
              {x.rows.slice(0, rows).map((r, i) => (
                <li key={r.team.id} className="tm-in-left" style={{ animationDelay: `${n * 90 + i * 45}ms` }}>
                  <PlaceLink to={r.team.place} className="tm-strap grid grid-cols-[44px_auto_minmax(0,1fr)_auto_auto] items-center gap-3 pr-4" style={{ height: rowH, fontSize: rowH > 56 ? 18 : 15 }}>
                    <span className="tm-rank h-full grid place-items-center font-logik-extended-bold tabular-nums">{r.place}</span>
                    <TeamCrest team={r.team} size={28} />
                    <span className="truncate font-semibold">{r.team.name}</span>
                    <span className="text-[12px] tabular-nums" style={{ color: r.move > 0 ? 'var(--win)' : r.move < 0 ? 'var(--loss)' : 'transparent' }}>{r.move > 0 ? '▲' : r.move < 0 ? '▼' : '·'}{r.move ? Math.abs(r.move) : ''}</span>
                    <span className="w-10 text-right font-logik-extended-bold tabular-nums text-[18px]">{r.points}</span>
                  </PlaceLink>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </Stage>
  );
}

function RecordScene({ kind }: { kind: 'newest' | 'kills' }) {
  const t = useTranslations('v6');
  const season = useSeason();
  const r = kind === 'kills' ? recordOf(season, 'kills') : newestRecord(season);
  if (!r) return null;
  const render = r.heroId > 0 ? heroRender(r.heroId) : undefined;
  return (
    <Stage className="!p-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {render && <img src={render} alt="" aria-hidden className="tm-in-right tm-render absolute right-[2%] bottom-0 h-[96%] max-w-[62%] object-contain object-bottom" />}
      <PlaceLink to={r.place} className="tm-stage-pad absolute inset-0 flex flex-col justify-center outline-none">
        <span className="tm-in-left tm-tag self-start px-3 py-1 text-[13px] font-bold uppercase tracking-[.16em]">{t('scenes.record')} · {r.label}</span>
        <span className="tm-in-left font-logik-extended-bold tabular-nums leading-[.9] text-[clamp(96px,17vw,260px)]" style={{ color: 'var(--ink-title)', animationDelay: '60ms' }}>{r.text}</span>
        <span className="tm-in-left mt-4 flex items-center gap-4" style={{ animationDelay: '120ms' }}>
          <PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={64} />
          <span className="min-w-0"><span className="block font-logik-extended-bold uppercase text-[clamp(20px,2vw,32px)]" style={{ color: 'var(--ink-title)' }}>{r.name}</span><span className="block text-[15px]" style={{ color: 'var(--ink-muted)' }}>{[r.heroId > 0 ? heroName(r.heroId) : null, r.team?.name, r.opponent ? `${t('vs')} ${r.opponent.name}` : null].filter(Boolean).join(' · ')}</span></span>
        </span>
      </PlaceLink>
    </Stage>
  );
}

function TeamScene({ team }: { team: Team }) {
  const season = useSeason();
  const rec = season.recordOfTeam(team.id);
  return (
    <Stage className="!p-0 overflow-hidden">
      <TeamColor team={team} className="absolute inset-0"><span className="tm-glow absolute inset-0" aria-hidden /></TeamColor>
      <div className="tm-stage-pad absolute inset-0 grid grid-cols-[auto_minmax(0,1fr)] max-md:grid-cols-1 items-center gap-x-[5%]">
        <PlaceLink to={team.place} className="tm-in-zoom justify-self-center"><TeamCrest team={team} size={320} className="!w-[clamp(110px,36vh,340px)] !h-[clamp(110px,36vh,340px)] drop-shadow-[0_20px_50px_rgba(0,0,0,.6)]" /></PlaceLink>
        <div className="min-w-0">
          <PlaceLink to={team.place} className="tm-in-right block"><FitText text={team.name} max={84} min={24} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></PlaceLink>
          <p className="tm-in-right mt-2 text-[17px] tabular-nums" style={{ color: 'var(--ink-muted)', animationDelay: '60ms' }}>{[season.rankOf(team.id) < 999 ? shared('team.place', { n: season.rankOf(team.id) }) : null, rec.w + rec.l ? `${rec.w}–${rec.l}` : null, team.motto ? `„${team.motto}”` : null].filter(Boolean).join(' · ')}</p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-4">
            {team.players.map((p, i) => (
              <li key={p.id} className="tm-in-up" style={{ animationDelay: `${120 + i * 60}ms` }}>
                <PlaceLink to={p.place} className="flex flex-col items-center gap-2 w-[92px] text-center"><PlayerAvatar player={p} size={72} /><span className="w-full truncate text-[14px] font-semibold">{p.name}</span></PlaceLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Stage>
  );
}

function PlayerScene() {
  const season = useSeason();
  const best = topPlayers(season, null, 1)[0];
  const p = best?.player;
  if (!best || !p) return null;
  const x = season.hasStats ? season.model.playerById.get(p.id) : null;
  const heroes = x?.heroes.slice(0, 3) ?? [];
  const render = heroes[0] ? heroRender(heroes[0].heroId) : undefined;
  return (
    <Stage className="!p-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {render && <img src={render} alt="" aria-hidden className="tm-in-left tm-render tm-render-left absolute left-[1%] bottom-0 h-[92%] max-w-[50%] object-contain object-bottom" />}
      <PlaceLink to={p.place} className="tm-stage-pad absolute inset-0 grid justify-items-end content-center text-right outline-none">
        <span className="tm-in-right"><PlayerAvatar player={p} size={132} className="max-md:!w-24 max-md:!h-24" ring="var(--accent)" /></span>
        <span className="tm-in-right mt-4 block w-full max-w-[60%] max-md:max-w-full" style={{ animationDelay: '60ms' }}><FitText text={p.name} max={88} min={26} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></span>
        <span className="tm-in-right mt-1 text-[17px]" style={{ color: 'var(--ink-muted)', animationDelay: '100ms' }}>{[p.role, best.team?.name].filter(Boolean).join(' · ')}</span>
        <span className="tm-in-right mt-4 font-logik-extended-bold tabular-nums text-[clamp(40px,5vw,72px)] leading-none" style={{ color: 'var(--ink-title)', animationDelay: '140ms' }}>{best.value.toFixed(1)}</span>
        <span className="tm-in-right text-[14px]" style={{ color: 'var(--ink-muted)', animationDelay: '160ms' }}>{shared('player.score')}</span>
      </PlaceLink>
    </Stage>
  );
}

function CountdownScene() {
  const season = useSeason();
  const persona = usePersona();
  const w = words(season.registration.closes, season.zone);
  return (
    <Stage className="flex flex-col items-center justify-center text-center">
      <span className="tm-in-up tm-tag px-3 py-1 text-[14px] font-bold uppercase tracking-[.16em]">{w.weekdayLong} {w.dateLong}, {w.time}</span>
      <span className="tm-in-zoom mt-4 font-logik-extended-bold tabular-nums leading-none text-[clamp(64px,13vw,200px)]" style={{ color: 'var(--ink-title)' }}><Countdown to={season.registration.closes} /></span>
      {!persona.team && <PlaceLinkButton to={{ kind: 'account', tab: 'register' }} label={shared('start.register')} />}
    </Stage>
  );
}

function PlaceLinkButton({ to, label }: { to: Place; label: string }) {
  return <PlaceLink to={to} className="tm-in-up mt-8 tm-cta inline-flex items-center gap-3 px-8 h-14 font-logik-extended-bold uppercase tracking-wider text-[16px]">{label}</PlaceLink>;
}

function SignedScene() {
  const season = useSeason();
  const list = [...season.teams].reverse();
  const cols = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(list.length * 2))));
  return (
    <Stage className="flex items-center justify-center">
      <ul className="grid gap-x-6 gap-y-5 w-full max-w-[1300px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
        {list.map((x, i) => (
          <li key={x.id} className="tm-in-up" style={{ animationDelay: `${i * 35}ms` }}>
            <PlaceLink to={x.place} className="flex flex-col items-center gap-2 text-center"><TeamCrest team={x} size={88} className="max-md:!w-14 max-md:!h-14" /><span className="w-full"><FitText text={x.name} max={14} min={10} lines={2} className="font-semibold" /></span></PlaceLink>
          </li>
        ))}
      </ul>
    </Stage>
  );
}

function ChampionScene({ team }: { team: Team }) {
  return (
    <Stage className="!p-0 overflow-hidden">
      <TeamColor team={team} className="absolute inset-0"><span className="tm-rays absolute left-1/2 top-[45%] w-[160vmax] h-[160vmax]" aria-hidden /></TeamColor>
      <PlaceLink to={team.place} className="tm-stage-pad absolute inset-0 flex flex-col items-center justify-center text-center outline-none">
        <TeamCrest team={team} size={340} className="tm-in-zoom !w-[clamp(120px,40vh,360px)] !h-[clamp(120px,40vh,360px)] drop-shadow-[0_24px_60px_rgba(0,0,0,.6)]" />
        <span className="tm-in-up mt-6 block w-full max-w-[1100px]"><FitText text={team.name} max={96} min={26} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></span>
      </PlaceLink>
    </Stage>
  );
}

function BracketScene() {
  const season = useSeason();
  return <Stage className="!px-4"><div className="tm-in-up h-full"><Bracket matches={season.bracket} /></div></Stage>;
}

/** The scenes of this moment, in the order the director plays them. */
export function useProgramme(): Scene[] {
  const t = useTranslations('v6');
  const season = useSeason();
  const persona = usePersona();
  return useMemo(() => {
    const out: Scene[] = [];
    const hero: Scene = { id: 'hero', name: season.world.bundle.config.name, line: null, to: null, seconds: 9, node: <HeroScene /> };
    const versus = (m: SeasonMatch, id: string): Scene => ({ id, name: m.status === 'live' ? t('scenes.live') : t('scenes.next'), line: [matchContext(season, m), t('lines.bo', { n: m.bestOf })].filter(Boolean).join(' · '), to: m.place, seconds: 8, node: <VersusScene m={m} /> });
    const results: Scene | null = season.results.length ? { id: 'results', name: t('scenes.results'), line: season.lastResults(1)[0] ? words(season.lastResults(1)[0].end, season.zone).dateLong : null, to: { kind: 'schedule' }, seconds: 8, node: <ResultsScene /> } : null;
    const table: Scene | null = season.tables.length && season.leader ? { id: 'table', name: t('scenes.table'), line: t('lines.leads', { team: season.leader.team.name, points: season.leader.points }), to: { kind: 'tables' }, seconds: 8, node: <TableScene /> } : null;
    const rec = season.hasStats ? newestRecord(season) : null;
    const record: Scene | null = rec ? { id: 'record', name: t('scenes.record'), line: `${rec.label} · ${rec.name}`, to: rec.place, seconds: 7, node: <RecordScene kind="newest" /> } : null;
    const lead = season.leader?.team ?? persona.team ?? null;
    const team: Scene | null = lead && season.drawn ? { id: 'team', name: t('scenes.team'), line: lead.name, to: lead.place, seconds: 7, node: <TeamScene team={lead} /> } : null;
    const top = topPlayers(season, null, 1)[0];
    const player: Scene | null = top?.player ? { id: 'player', name: t('scenes.player'), line: `${top.name} · ${t('lines.score', { score: top.value.toFixed(1) })}`, to: top.player.place, seconds: 7, node: <PlayerScene /> } : null;
    const add = (...s: (Scene | null)[]) => s.forEach((x) => x && out.push(x));
    if (!season.drawn) {
      add(hero, season.registrationOpen ? { id: 'countdown', name: t('scenes.countdown'), line: t('lines.closes', { date: words(season.registration.closes, season.zone).dateLong, time: words(season.registration.closes, season.zone).time }), to: persona.team ? { kind: 'teams' } : { kind: 'account', tab: 'register' }, seconds: 8, node: <CountdownScene /> } : null);
      add(season.teams.length ? { id: 'signed', name: t('scenes.signed'), line: t('lines.signed', { n: season.teams.length }), to: { kind: 'teams' }, seconds: 8, node: <SignedScene /> } : null);
      return out;
    }
    if (season.champion) {
      add({ id: 'champion', name: t('scenes.champion'), line: season.champion.name, to: season.champion.place, seconds: 9, node: <ChampionScene team={season.champion} /> }, hero, player ? { ...player, name: t('scenes.mvp') } : null, record, season.bracket.length ? { id: 'bracket', name: t('scenes.bracket'), line: null, to: { kind: season.has.lan ? 'lan' : 'bracket' }, seconds: 9, node: <BracketScene /> } : null, results);
      return out;
    }
    const live = season.liveMatch;
    if (live) {
      const l = (n: number) => versus(live, `live${n}`);
      add(l(0), hero, results, l(1), table, record, l(2), team, player);
      return out;
    }
    const next = season.nextMatch;
    if (season.phase === 'bracket') {
      add(hero, next ? versus(next, 'next') : null, season.bracket.length ? { id: 'bracket', name: t('scenes.bracket'), line: null, to: { kind: season.has.lan ? 'lan' : 'bracket' }, seconds: 9, node: <BracketScene /> } : null, results, record, player);
      return out;
    }
    add(hero, next ? versus(next, 'next') : null, results, table, record, team, player);
    return out;
  }, [season, persona, t]);
}
