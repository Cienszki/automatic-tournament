'use client';

// Statystyki's Przegląd in Klasyka's open style (WP-85): a hub that shows the most interesting
// numbers of the season and leads into the pages behind them. The main pages stand as an index with
// their headline number; the chosen one is drawn large beside it and the index moves on by itself
// until somebody points at it. The games, the match preparation and the advanced index stand in a
// column on the right. No panels: type on the page, hairlines and one faded hero picture.
// Before the first game, StatsBefore shows what the earlier editions left behind.

import { ChevronRight, ClipboardList, Dices, Layers, ListOrdered, Users, type LucideIcon } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { buildOverview, type OverviewData } from '@/features/stats/domain/overview';
import type { PlayerX, TeamX } from '@/features/stats/domain/model';
import { heroName } from '@/lib/stats-lab/heroes';
import { cn } from '@/lib/utils';
import { useIsLight, useSeason } from '../context';
import { PAST, type PastLeader, type PastRecord } from '../fixtures/past';
import { PlaceLink, useReducedMotion } from '../nav';
import type { Place } from '../places';
import { HeroIcon, HeroWide, Label, PlayerAvatar, TeamCrest, useBox } from '../pieces/basics';
import { HeroButtons } from '../pieces/links';
import type { Season } from '../season/season';
import { recordLabel, topPlayers } from '../season/numbers';
import { t } from '../text';
import './games.css';

const MAIN = ['rankingi', 'rekordy', 'liderzy', 'bohaterowie', 'druzyna-tygodnia', 'osiagniecia', 'elo'] as const;
type Main = (typeof MAIN)[number];
const NEXT_MS = 7000;
const pagePlace = (id: string): Place => ({ kind: 'stats-page', id });
const num = (v: number, digits = 1) => v.toFixed(digits);
const muted = { color: 'var(--ink-muted)' } as const;
const heading = { color: 'var(--ink-heading)' } as const;

/** Where a player or a team of the stats model lives in the prototype. */
function usePlaces(season: Season) {
  return useMemo(() => ({
    player: (p: PlayerX | undefined): Place | undefined => (p ? season.world.playerById.get(p.id)?.place : undefined),
    team: (x: TeamX | undefined): Place | undefined => (x ? season.team(x.id)?.place ?? undefined : undefined),
  }), [season]);
}

/** One chapter's headline: the number, what it is, and a face. */
function face(id: Main, d: OverviewData): { value: string; line: string; visual: React.ReactNode; heroId?: number } {
  switch (id) {
    case 'rankingi': { const x = d.rankings.team; return { value: x ? num(x.value) : '–', line: [t('hub.perGame'), x?.team.name].filter(Boolean).join(' · '), visual: <TeamCrest team={x ? { name: x.team.name, tag: x.team.tag ?? null, logoUrl: x.team.logoUrl ?? null } : null} size={40} /> }; }
    case 'rekordy': { const r = d.records[0]; return { value: r?.value ?? '–', line: r ? `${r.label.toLowerCase()} · ${r.perf.player?.name ?? ''}` : '', visual: <PlayerAvatar player={r?.perf.player ? { name: r.perf.player.name, avatar: r.perf.player.avatar } : null} size={40} />, heroId: r?.perf.heroId }; }
    case 'liderzy': { const l = d.leaders[0]; return { value: l ? num(l.value) : '–', line: [t('hub.perGame'), l?.player.name].filter(Boolean).join(' · '), visual: <PlayerAvatar player={l ? { name: l.player.name, avatar: l.player.avatar } : null} size={40} />, heroId: l?.player.heroes[0]?.heroId }; }
    case 'bohaterowie': { const h = d.heroes[0]; return { value: h ? `${h.contest}×` : '–', line: h ? `${t('hub.inDraft')} · ${heroName(h.heroId)}` : '', visual: h ? <HeroIcon heroId={h.heroId} size={40} className="rounded-full" /> : null, heroId: h?.heroId }; }
    case 'druzyna-tygodnia': { const b = d.totw ? [...d.totw.picks].sort((x, y) => y.entry.avg - x.entry.avg)[0] : null; return { value: b ? num(b.entry.avg) : '–', line: d.totw && b ? `${d.totw.label.toLowerCase()} · ${b.entry.player.name}` : '', visual: <PlayerAvatar player={b ? { name: b.entry.player.name, avatar: b.entry.player.avatar } : null} size={40} />, heroId: b?.entry.best.heroId }; }
    case 'osiagniecia': return { value: `${d.achievements.lit}/${d.achievements.total}`, line: t('hub.thresholds'), visual: <Medallion lit={d.achievements.lit} total={d.achievements.total} /> };
    case 'elo': { const e = d.elo[0]; return { value: e ? String(Math.round(e.rating)) : '–', line: e ? `${t('hub.elo')} · ${e.team.name}` : '', visual: <TeamCrest team={e ? { name: e.team.name, tag: e.team.tag ?? null, logoUrl: e.team.logoUrl ?? null } : null} size={40} /> }; }
  }
}

/** The share of thresholds reached, as a ring in the accent colour. */
function Medallion({ lit, total }: { lit: number; total: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden>
      <circle cx={20} cy={20} r={r} fill="none" stroke="var(--line-strong)" strokeWidth={4} />
      <circle cx={20} cy={20} r={r} fill="none" stroke="var(--accent)" strokeWidth={4} strokeDasharray={`${(c * lit) / Math.max(1, total)} ${c}`} transform="rotate(-90 20 20)" strokeLinecap="round" />
    </svg>
  );
}

function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values); const hi = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 120},${30 - ((v - lo) / Math.max(1, hi - lo)) * 26 - 2}`).join(' ');
  return <svg width={120} height={30} viewBox="0 0 120 30" aria-hidden className="shrink-0 max-sm:hidden"><polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" /></svg>;
}

// -- The chosen chapter, large --------------------------------------------------------------------

/** One line of a spotlight: a face, a name with what it is, a number. Links to whoever it is about. */
function Row({ to, lead, visual, name, line, value, strong }: { to?: Place; lead?: React.ReactNode; visual: React.ReactNode; name: string; line?: string; value: string; strong?: boolean }) {
  const body = (
    <span className="flex items-center gap-4 py-2.5">
      {lead !== undefined && <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.1em] max-sm:w-[4.5rem] max-sm:tracking-normal" style={muted}>{lead}</span>}
      {visual}
      <span className="flex-1 min-w-0">
        <span className={cn('block font-logik-extended-bold leading-tight [overflow-wrap:anywhere]', strong ? 'text-[22px]' : 'text-[17px]')} style={{ color: 'var(--ink-title)' }}>{name}</span>
        {line && <span className="block text-[13px] truncate" style={muted}>{line}</span>}
      </span>
      <span className={cn('font-logik-extended-bold tabular-nums shrink-0', strong ? 'text-[30px]' : 'text-[22px]')} style={{ color: strong ? 'var(--mark)' : 'var(--ink-heading)' }}>{value}</span>
    </span>
  );
  return <li className="flex flex-col justify-center" style={{ borderBottom: '1px solid var(--line)' }}>{to ? <PlaceLink to={to} className="block hover:bg-[var(--wash)] -mx-2 px-2">{body}</PlaceLink> : body}</li>;
}

function Spotlight({ id, d }: { id: Main; d: OverviewData }) {
  const season = useSeason();
  const at = usePlaces(season);
  const avatar = (p: PlayerX, size = 44) => <PlayerAvatar player={{ name: p.name, avatar: p.avatar }} size={size} />;
  const crest = (x: TeamX, size = 44) => <TeamCrest team={{ name: x.name, tag: x.tag ?? null, logoUrl: x.logoUrl ?? null }} size={size} />;
  switch (id) {
    case 'rankingi': {
      const best = Math.max(...d.rankings.roles.map((r) => r.value));
      return (
        <>
          <ol className="hub-rows">{d.rankings.roles.map((r) => <Row key={r.role} to={at.player(r.player)} lead={r.role} visual={avatar(r.player)} name={r.player.name} line={r.player.team?.name} value={num(r.value)} strong={r.value === best} />)}</ol>
          {d.rankings.team && <ol className="hub-rows hub-last mt-3"><Row to={at.team(d.rankings.team.team)} lead={t('hub.bestTeam')} visual={crest(d.rankings.team.team, 36)} name={d.rankings.team.team.name} value={num(d.rankings.team.value)} /></ol>}
        </>
      );
    }
    case 'rekordy':
      return <ol className="hub-rows">{d.records.slice(0, 6).map((r, i) => <Row key={r.key} to={at.player(r.perf.player)} lead={r.label} visual={<HeroIcon heroId={r.perf.heroId} size={40} className="rounded-full" />} name={r.perf.player?.name ?? '?'} line={[r.perf.team?.name, heroName(r.perf.heroId)].filter(Boolean).join(' · ')} value={r.value} strong={i === 0} />)}</ol>;
    case 'liderzy':
      return <ol className="hub-rows">{topPlayers(season, null, 5).map((l, i) => <Row key={l.id} to={l.place} lead={String(i + 1)} visual={<PlayerAvatar player={l} size={44} />} name={l.name} line={[l.role, l.team?.name].filter(Boolean).join(' · ')} value={num(l.value)} strong={i === 0} />)}</ol>;
    case 'bohaterowie':
      return <ol className="hub-rows">{d.heroes.map((h, i) => <Row key={h.heroId} visual={<HeroWide heroId={h.heroId} width={72} />} name={heroName(h.heroId)} line={[t('hub.picksBans', { picks: h.picks, bans: h.bans }), h.picks ? t('hub.winRate', { n: Math.round(h.wr * 100) }) : null].filter(Boolean).join(' · ')} value={`${h.contest}×`} strong={i === 0} />)}</ol>;
    case 'druzyna-tygodnia':
      return d.totw ? <ol className="hub-rows">{d.totw.picks.map((p) => <Row key={p.role} to={at.player(p.entry.player)} lead={p.role} visual={avatar(p.entry.player)} name={p.entry.player.name} line={[p.entry.player.team?.name, p.entry.opp ? `${p.entry.result ?? ''} ${t('common.vs')} ${p.entry.opp.name}`.trim() : null].filter(Boolean).join(' · ')} value={num(p.entry.avg)} />)}</ol> : null;
    case 'osiagniecia':
      return (
        <ol className="hub-rows">{d.achievements.featured.slice(0, 6).map((a) => (
          <Row key={a.a.id} visual={<Medallion lit={a.byTier.filter(Boolean).length} total={3} />} name={a.a.name}
            line={a.unlocks.slice(0, 3).map((u) => u.player.name).join(', ') || undefined} value={String(a.unlocks.length)} />
        ))}</ol>
      );
    case 'elo':
      return <ol className="hub-rows">{d.elo.map((e, i) => <Row key={e.team.id} to={at.team(e.team)} lead={String(i + 1)} visual={<>{crest(e.team)}</>} name={e.team.name} line={undefined} value={String(Math.round(e.rating))} strong={i === 0} />)}</ol>;
  }
}

/** The index of the main pages; the chosen one carries the accent bar and the timer line. */
function Index({ d, on, paused, pick, links }: { d: OverviewData; on: number; paused: boolean; pick: (i: number) => void; links: boolean }) {
  const season = useSeason();
  return (
    <ol className={cn('flex flex-col', !links && 'hub-fill h-full')}>
      {MAIN.map((id, i) => {
        const page = PAGE_BY_ID.get(id)!;
        const Icon = page.icon;
        const f = face(id, d);
        const here = !links && i === on;
        return (
          <li key={id} className="relative" style={{ borderBottom: '1px solid var(--line)' }}>
            <PlaceLink to={pagePlace(id)} onMouseEnter={() => pick(i)} onFocus={() => pick(i)}
              className="group h-full flex items-center gap-3 py-3 pl-4 pr-2 hover:bg-[var(--wash)]" style={here ? { background: 'var(--accent-wash)' } : undefined}>
              <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[3px]" style={{ background: here ? 'var(--accent)' : 'transparent' }} />
              <span className="w-10 h-10 grid place-items-center shrink-0">{f.visual}</span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-1.5 text-[13px] font-logik-extended-bold uppercase leading-tight" style={heading}><Icon className="w-3.5 h-3.5 shrink-0" style={here ? { color: 'var(--mark)' } : muted} aria-hidden /><span className="truncate">{pageTitle(page, season.format)}</span></span>
                <span className="block text-[12px] truncate mt-0.5" style={muted}>{f.line}</span>
              </span>
              <span className="font-logik-extended-bold tabular-nums text-[19px] shrink-0" style={{ color: here ? 'var(--mark)' : 'var(--ink-heading)' }}>{f.value}</span>
            </PlaceLink>
            {here && !paused && <span key={`${id}-${on}`} aria-hidden className="hub-timer absolute left-0 right-0 bottom-[-1px] h-[2px] origin-left" style={{ background: 'var(--accent)', animationDuration: `${NEXT_MS}ms` }} />}
          </li>
        );
      })}
    </ol>
  );
}

// -- The column on the right --------------------------------------------------------------------

function Door({ to, icon: Icon, title, hook }: { to: Place; icon: LucideIcon; title: string; hook: string }) {
  return (
    <li style={{ borderBottom: '1px solid var(--line)' }}>
      <PlaceLink to={to} className="group flex items-center gap-4 py-3 -mx-2 px-2 hover:bg-[var(--wash)]">
        <Icon className="w-6 h-6 shrink-0" style={{ color: 'var(--mark)' }} aria-hidden />
        <span className="flex-1 min-w-0"><span className="block font-logik-extended-bold uppercase text-[14px] leading-tight" style={heading}>{title}</span><span className="block text-[13px] mt-0.5" style={muted}>{hook}</span></span>
        <ChevronRight className="w-4 h-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
      </PlaceLink>
    </li>
  );
}

function Side({ d }: { d: OverviewData }) {
  const season = useSeason();
  const icon = (id: string) => PAGE_BY_ID.get(id)?.icon ?? Dices;
  const title = (id: string) => { const p = PAGE_BY_ID.get(id); return p ? pageTitle(p, season.format) : id; };
  return (
    <div className="min-w-0 flex flex-col gap-8 pb-1">
      <section>
        <Label>{t('hub.play')}</Label>
        <ul>
          {season.has.cards && <Door to={{ kind: 'cards' }} icon={Layers} title={t('places.cards')} hook={t('hub.cards')} />}
          {season.has.pickem && <Door to={{ kind: 'pickem' }} icon={ListOrdered} title={t('places.pickem')} hook={t('hub.pickem')} />}
          {season.has.fantasy && <Door to={{ kind: 'fantasy' }} icon={Users} title={t('places.fantasy')} hook={t('hub.fantasy')} />}
          <Door to={pagePlace('dotadle')} icon={icon('dotadle')} title={title('dotadle')} hook={t('hub.dotadle')} />
          <Door to={pagePlace('kto-to')} icon={icon('kto-to')} title={title('kto-to')} hook={t('hub.ktoTo')} />
          <Door to={pagePlace('wyzej-nizej')} icon={icon('wyzej-nizej')} title={title('wyzej-nizej')} hook={t('hub.higher')} />
        </ul>
      </section>
      <section className="mt-auto">
        <Label>{t('hub.captains')}</Label>
        <PlaceLink to={{ kind: 'prep' }} className="group block py-2 -mx-2 px-2 hover:bg-[var(--wash)]">
          <span className="flex items-center gap-2 font-logik-extended-bold uppercase text-[15px]" style={heading}><ClipboardList className="w-5 h-5 shrink-0" style={{ color: 'var(--mark)' }} aria-hidden />{t('places.prep')}</span>
          <span className="block text-[14px] mt-1.5 max-w-[46ch]">{t('hub.prepLine')}</span>
          <span className="mt-3 flex items-center gap-1.5">
            {d.heroes.map((h) => <HeroIcon key={h.heroId} heroId={h.heroId} size={26} className="rounded-full opacity-80 group-hover:opacity-100" />)}
            <span className="ml-auto inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-widest" style={{ color: 'var(--mark)' }}>{t('hub.prepGo')}<ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
          </span>
        </PlaceLink>
        <ul className="mt-2" style={{ borderTop: '1px solid var(--line)' }}><Door to={{ kind: 'stats-advanced' }} icon={Dices} title={t('hub.advanced')} hook={PAGE_BY_ID.get('meta')?.blurb ?? ''} /></ul>
      </section>
    </div>
  );
}

// -- The hub ------------------------------------------------------------------------------------

export function StatsHub() {
  const season = useSeason();
  const d = useMemo(() => buildOverview(season.model, season.format), [season.model, season.format]);
  const [ref, box] = useBox<HTMLDivElement>();
  const wide = box.w >= 1024;
  const reduced = useReducedMotion();
  const [on, setOn] = useState(0);
  const [hold, setHold] = useState(false);
  const paused = hold || reduced || !wide;
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => setOn((i) => (i + 1) % MAIN.length), NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [on, paused]);
  const id = wide ? MAIN[on] : 'rankingi';
  const page = PAGE_BY_ID.get(id)!;
  const art = face(id, d).heroId;
  const light = useIsLight();
  return (
    <div ref={ref} className={cn('min-h-full', wide && 'h-full min-h-[600px]')}>
      {box.w > 0 && (
        <div className={cn('grid gap-x-14 gap-y-10 pt-2', wide ? 'h-full grid-cols-[minmax(0,2.4fr)_minmax(300px,1fr)]' : 'grid-cols-1')}>
          <div className={cn('min-w-0 grid gap-x-10 gap-y-8', wide ? 'h-full min-h-0 grid-cols-[minmax(280px,340px)_minmax(0,1fr)]' : 'grid-cols-1')} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
            {wide && <Index d={d} on={on} paused={paused} pick={setOn} links={false} />}
            <section className={cn('relative min-w-0', wide && 'h-full min-h-0 flex flex-col')} aria-live="off">
              {art ? <div aria-hidden className="hub-art absolute -top-2 right-0 w-[78%] max-w-[760px] pointer-events-none" style={light ? { opacity: 0.12 } : undefined}><HeroWide heroId={art} width="100%" /></div> : null}
              <div key={id} className={cn('relative hub-in', wide && 'flex-1 min-h-0 flex flex-col')}>
                <PlaceLink to={pagePlace(id)} className="group inline-block">
                  <h2 className="font-logik-extended-bold uppercase leading-[0.95] tracking-tight" style={{ color: 'var(--ink-title)', fontSize: wide ? 'clamp(34px, 3.2cqi, 54px)' : '30px' }}>{pageTitle(page, season.format)}</h2>
                  <span className="mt-2 flex items-center gap-1.5 text-[14px]" style={muted}>{page.blurb}<ChevronRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--mark)' }} aria-hidden /></span>
                </PlaceLink>
                <div className={cn('mt-5 max-w-[880px]', wide && 'hub-fill flex-1 min-h-0')}><Spotlight id={id} d={d} /></div>
              </div>
            </section>
            {!wide && <Index d={d} on={-1} paused pick={() => undefined} links />}
          </div>
          <Side d={d} />
        </div>
      )}
    </div>
  );
}

// -- Before the first game: the earlier editions -----------------------------------------------

/** The earlier editions of this organizer, newest first, with what they left behind. */
function earlier(season: Season) {
  const { editions } = season.world.bundle;
  const me = editions.find((e) => e.slug === season.world.slug);
  const start = me?.startsAt ?? Infinity;
  return editions.filter((e) => e.slug !== season.world.slug && (e.startsAt ?? Infinity) < start && PAST[e.slug]).sort((a, b) => (b.startsAt ?? 0) - (a.startsAt ?? 0)).map((e) => ({ edition: e, stats: PAST[e.slug] }));
}

function PastRow({ lead, avatar, name, line, value, strong, heroId }: { lead: string; avatar?: { name: string; avatar: string | null }; heroId?: number; name: string; line: string; value: string; strong?: boolean }) {
  return (
    <li className="flex items-center gap-4 py-2.5" style={{ borderBottom: '1px solid var(--line)' }}>
      <span className="w-28 shrink-0 text-[12px] uppercase tracking-[0.14em] max-sm:w-20 max-sm:tracking-normal" style={muted}>{lead}</span>
      {heroId ? <HeroIcon heroId={heroId} size={40} className="rounded-full" /> : <PlayerAvatar player={avatar} size={40} />}
      <span className="flex-1 min-w-0"><span className="block font-logik-extended-bold text-[16px] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{name}</span><span className="block text-[13px] truncate" style={muted}>{line}</span></span>
      <span className={cn('font-logik-extended-bold tabular-nums shrink-0', strong ? 'text-[26px]' : 'text-[20px]')} style={{ color: strong ? 'var(--mark)' : 'var(--ink-heading)' }}>{value}</span>
    </li>
  );
}

export function StatsBefore({ fallback }: { fallback: React.ReactNode }) {
  const season = useSeason();
  const past = useMemo(() => earlier(season), [season]);
  const [ref, box] = useBox<HTMLDivElement>();
  if (!past.length) return <>{fallback}</>;
  const { edition, stats } = past[0];
  // The best single game of each kind over every earlier edition.
  const allTime = new Map<string, PastRecord & { edition: string }>();
  for (const p of past) for (const r of p.stats.records) { const was = allTime.get(r.key); if (!was || r.value > was.value) allTime.set(r.key, { ...r, edition: p.edition.name }); }
  const best = Math.max(...stats.roles.map((r) => r.value));
  const leader = (r: PastLeader) => ({ name: r.name, avatar: r.avatar });
  const wide = box.w >= 1024;
  return (
    <div ref={ref} className="pt-2">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pb-6" style={{ borderBottom: '1px solid var(--line)' }}>
        <p className="text-[15px]" style={muted}>{t('stats.empty')}</p>
        <HeroButtons className="ml-auto" />
      </div>
      <div className={cn('grid gap-x-14 gap-y-10 pt-8', wide ? 'grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'grid-cols-1')}>
        <section className="min-w-0">
          <p className="text-[12px] uppercase tracking-[0.2em] font-logik-extended-bold" style={{ color: 'var(--mark)' }}>{t('past.edition')}</p>
          <h2 className="mt-1 font-logik-extended-bold uppercase leading-[0.95] tracking-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)', fontSize: wide ? 'clamp(30px, 2.6cqi, 46px)' : '28px' }}>{edition.name}</h2>
          <p className="mt-2 text-[14px]" style={muted}>{[t('common.games', { n: stats.games }), t('common.teams', { n: edition.teams }), edition.champion ? t('past.champion', { team: edition.champion }) : null].filter(Boolean).join(' · ')}</p>
          <Label className="mt-7" right={t('hub.perGame')}>{t('past.best')}</Label>
          <ol>{stats.roles.map((r) => <PastRow key={r.role} lead={r.role ?? ''} avatar={leader(r)} name={r.name} line={[r.team, t('common.games', { n: r.games })].filter(Boolean).join(' · ')} value={num(r.value)} strong={r.value === best} />)}</ol>
          <Label className="mt-8">{t('past.draft')}</Label>
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {stats.heroes.map((h) => <li key={h.heroId} className="flex items-center gap-3"><HeroWide heroId={h.heroId} width={64} /><span><span className="block text-[14px] font-bold">{heroName(h.heroId)}</span><span className="block text-[12px] tabular-nums" style={muted}>{t('hub.picksBans', { picks: h.picks, bans: h.bans })}</span></span></li>)}
          </ul>
        </section>
        <section className="min-w-0">
          <p className="text-[12px] uppercase tracking-[0.2em] font-logik-extended-bold" style={{ color: 'var(--mark)' }}>{t('past.editions', { n: past.length })}</p>
          <h2 className="mt-1 mb-7 font-logik-extended-bold uppercase leading-[0.95] tracking-tight" style={{ color: 'var(--ink-title)', fontSize: wide ? 'clamp(30px, 2.6cqi, 46px)' : '28px' }}>{t('past.allTime')}</h2>
          <ol>{[...allTime.values()].slice(0, 8).map((r, i) => <PastRow key={r.key} lead={recordLabel(r.key)} heroId={r.heroId} name={r.name} line={[r.team, heroName(r.heroId), r.edition].filter(Boolean).join(' · ')} value={r.text} strong={i === 0} />)}</ol>
        </section>
      </div>
    </div>
  );
}
