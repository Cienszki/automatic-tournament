'use client';

// The band along the bottom of Statystyki's overview (WP-91), in three parts: what the last round or
// week changed, the visitor's own numbers and the way into the match preparation (a radar with the heroes of
// the visitor's next opponent).

import { ChevronRight } from 'lucide-react';
import React from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../context';
import { HeroIcon, TeamCrest } from '../../pieces/basics';
import type { Place } from '../../places';
import { words } from '../../season/time';
import { t } from '../../text';
import { climbIn, freshRecord, mine, mostBanned, upsetIn, type Hub, type Slice } from './data';
import { Big, Crest, Face, Figure, heroName, MARK, MUTED, statsPage, To, usePlaces } from './kit';
import { sinceLabel } from './words';

/** One fact: a picture, its number and who it is about. */
function Fact({ to, picture, value, line, name, phone }: { to?: Place; picture: React.ReactNode; value: string; line: string; name: string; phone?: boolean }) {
  return (
    <To to={to} className="ov-cell">
      {picture}
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-tight" style={MUTED}>{line}</span>
        <Big text={value} max={phone ? 34 : 36} min={16} className="!leading-[1.05]" />
        <Big text={name} max={17} min={12} lines={2} className="ov-name !leading-tight" />
      </span>
    </To>
  );
}

/** A whole hero, standing on the band's floor. */
const Hero = ({ heroId, h }: { heroId: number; h: number }) => <span className="ov-hero" style={{ width: h * 0.76, height: h }}><span className="ov-floor" style={{ left: 0, right: 0, bottom: -7, height: 18 }} /><Figure heroId={heroId} w={640} wide={1.12} className="ov-shade" /></span>;

export type FactKey = 'record' | 'climb' | 'ban' | 'upset';
/** What a round, a week or the whole season changed. */
export function Facts({ hub, slice, show, phone, h = 140 }: { hub: Hub; slice: Slice; show: readonly FactKey[]; phone?: boolean; h?: number }) {
  const at = usePlaces();
  return (
    <>
      {show.map((key) => {
        switch (key) {
          case 'record': {
            const r = freshRecord(hub, slice);
            return r && <Fact key={key} phone={phone} to={statsPage('rekordy')} picture={r.perf.heroId ? <Hero heroId={r.perf.heroId} h={h} /> : <Face p={r.perf.player} size={72} />} value={r.value} line={t('overview.newRecord', { label: r.label.toLowerCase() })} name={r.perf.player?.name ?? ''} />;
          }
          case 'climb': {
            const c = climbIn(hub, slice);
            return c && c.to - c.from >= 1 ? <Fact key={key} phone={phone} to={at.team(c.team) ?? statsPage('elo')} picture={<Crest x={c.team} size={80} />} value={`+${Math.round(c.to - c.from)}`} line={t('overview.climb')} name={c.team.name} /> : null;
          }
          case 'ban': {
            const b = mostBanned(slice);
            return b && <Fact key={key} phone={phone} to={statsPage('bohaterowie')} picture={<Hero heroId={b.heroId} h={h} />} value={`${b.bans}×`} line={t('overview.banned')} name={heroName(b.heroId)} />;
          }
          case 'upset': {
            const u = upsetIn(hub, slice);
            return u && u.chance < 0.5 ? <Fact key={key} phone={phone} to={at.match(u.matchId)} picture={<Crest x={u.winner} size={80} />} value={u.score} line={t('overview.upset')} name={`${u.winner.name} ${t('common.vs')} ${u.loser.name}`} /> : null;
          }
        }
      })}
    </>
  );
}

/** How flat the radar lies: a circle seen from the side. */
const TILT = 0.4;
/** Where the heroes stand on it: the angle (0 is the top, clockwise) and how far from the middle. */
const SPOTS = [{ a: 0, r: 0.82 }, { a: 58, r: 0.8 }, { a: 128, r: 0.78 }, { a: 232, r: 0.78 }, { a: 302, r: 0.8 }] as const;
const TURN_S = 6;

/**
 * A radar lying flat like a table, with the heroes standing on it, whole: each lights up as the sweep passes
 * under it, and a ring spreads from its feet. In the middle, the opponent's crest.
 */
function Radar({ w, h, middle, heroes }: { w: number; h: number; middle: React.ReactNode; heroes: number[] }) {
  const R = w / 2;
  const cy = h - R * TILT - 6;
  const tall = Math.min(h * 0.52, w * 0.36);
  const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return { x: R + Math.cos(a) * R * r, y: cy + Math.sin(a) * R * r * TILT }; };
  return (
    <span className="ov-radar" style={{ width: w, height: h }}>
      <span className="ov-radar-dish" style={{ width: w, height: w, top: cy - R, transform: `scaleY(${TILT})` }}><span className="ov-radar-sweep" /></span>
      <svg aria-hidden width={w} height={h} className="absolute inset-0 overflow-visible" fill="none" stroke="var(--mark)">
        {[1, 0.7, 0.4].map((r, k) => <ellipse key={r} cx={R} cy={cy} rx={(R - 1) * r} ry={(R - 1) * r * TILT} strokeOpacity={k ? 0.4 : 0.85} strokeWidth={k ? 1 : 1.6} />)}
        {[0, 45, 90, 135].map((d) => { const [p, q] = [at(d, 1), at(d + 180, 1)]; return <line key={d} x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeOpacity={0.2} />; })}
        {Array.from({ length: 48 }, (_, k) => { const [p, q] = [at(k * 7.5, 1), at(k * 7.5, k % 4 ? 0.965 : 0.92)]; return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeOpacity={0.6} />; })}
      </svg>
      {middle && <span className="absolute grid place-items-center" style={{ left: 0, right: 0, bottom: h - cy - 4, zIndex: Math.round(cy) }}>{middle}</span>}
      {heroes.slice(0, SPOTS.length).map((id, k) => {
        const p = at(SPOTS[k].a, SPOTS[k].r);
        const delay = { animationDelay: `${(SPOTS[k].a / 360 - 1) * TURN_S}s` };
        return (
          <span key={id} className="absolute" style={{ left: p.x - tall / 2, top: p.y - tall, width: tall, height: tall, zIndex: Math.round(p.y) }}>
            <span className="ov-ping" style={{ ...delay, height: `${TILT * 100}%`, bottom: `${-TILT * 50}%` }} />
            <span className="ov-radar-blip" style={delay}><Figure heroId={id} w={640} wide={1.2} /></span>
          </span>
        );
      })}
    </span>
  );
}

/** Przygotowanie do meczu, on the visitor's next opponent if they have one. */
function Prep({ hub, w: width, h }: { hub: Hub; w: number; h: number }) {
  const season = useSeason();
  const team = usePersona().team;
  const next = team ? season.nextOf(team.id) : null;
  const rival = next && team ? season.opponent(next, team.id) : null;
  const theirs = rival ? hub.model.teamById.get(rival.id)?.heroPicks.filter((h) => h.heroId).slice(0, 5).map((h) => h.heroId) : null;
  const heroes = theirs?.length ? theirs : hub.d.heroes.map((h) => h.heroId);
  const w = next?.at ? words(next.at, season.zone) : null;
  return (
    <To to={rival && team ? { kind: 'prep', pair: [team.slug, rival.slug] } : { kind: 'prep' }} className="ov-cell group">
      <Radar w={width} h={h} heroes={heroes} middle={rival ? <TeamCrest team={rival} size={h * 0.32} /> : null} />
      <span className="min-w-0 flex-1">
        <Big text={t('places.prep')} max={22} min={12} lines={2} className="ov-name !leading-tight" style={{ color: 'var(--ink-heading)' }} />
        {rival
          ? <><span className="block mt-1.5 text-[16px] font-bold leading-tight">{t('common.vs')} {rival.name}</span>{w && <span className="block text-[13px]" style={MUTED}>{w.weekday}, {w.dateShort}, {w.time}</span>}</>
          : <span className="mt-1.5 inline-flex items-center gap-1 text-[14px] font-bold" style={MARK}>{t('overview.pickRival')}<ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>}
      </span>
    </To>
  );
}

function Mine({ hub, phone, tight }: { hub: Hub; phone?: boolean; tight?: boolean }) {
  const at = usePlaces();
  const persona = usePersona();
  const me = mine(hub, persona);
  if (!me) return null;
  return (
    <To to={at.player(me.player)} className="ov-cell">
      <Face p={me.player} size={phone ? 76 : tight ? 60 : 84} ring="var(--accent)" />
      <span className="min-w-0 flex-1">
        <span className={tight ? 'sr-only' : 'block text-[13px] leading-tight'} style={MUTED}>{me.player.role ? ROLE_LABEL[me.player.role] : ''}</span>
        {me.place && <span className="flex items-baseline gap-1.5"><span className="font-logik-extended-bold text-[36px] leading-[1.05] tabular-nums" style={MARK}>{me.place}.</span><span className="text-[14px]" style={MUTED}>{t('overview.ofPlayers', { n: me.of })}</span></span>}
        {me.best && <span className="block text-[13px] leading-snug"><span style={MUTED}>{me.best.label.toLowerCase()}:</span> <b className="font-logik-extended-bold tabular-nums text-[16px]">{me.best.value}</b><span style={MUTED}>, {t('overview.recordPlace', { n: me.best.place })}</span></span>}
      </span>
    </To>
  );
}

/** One part of the band, parted from the one before it by a line. */
const Part = ({ children, label }: { children: React.ReactNode; label?: string }) => (
  <section className="ov-part">
    {label && <h2>{label}</h2>}
    <div className="flex-1 min-h-0 flex items-center">{children}</div>
  </section>
);

export function Band({ hub, show = ['record', 'climb', 'ban'], phone, low, w = 1600 }: { hub: Hub; show?: readonly FactKey[]; phone?: boolean; low?: boolean; /** The band's width. */ w?: number }) {
  const season = useSeason();
  const persona = usePersona();
  const own = !!mine(hub, persona);
  const cut = hub.last;
  if (!cut) return null;
  const heading = sinceLabel(season.format, cut.key);
  if (phone) {
    return (
      <div className="flex flex-col gap-10">
        <section><h2 className="ov-phone-title">{heading}</h2><div className="grid gap-6 mt-4"><Facts hub={hub} slice={cut} show={show} phone /></div></section>
        {own && <section><h2 className="ov-phone-title">{t('overview.you')}</h2><div className="mt-4"><Mine hub={hub} phone /></div></section>}
        <Prep hub={hub} w={186} h={150} />
      </div>
    );
  }
  const h = low ? 158 : 204;
  const tight = w < 1440;
  return (
    <div className="ov-band shrink-0" style={{ height: h, gridTemplateColumns: own ? (tight ? 'minmax(0, 2.4fr) minmax(0, 1.1fr) minmax(0, 1.55fr)' : 'minmax(0, 2.75fr) minmax(0, 1.05fr) minmax(0, 1.5fr)') : 'minmax(0, 2.2fr) minmax(0, 1.4fr)' }}>
      <Part label={heading}><div className="grid gap-x-5 w-full" style={{ gridTemplateColumns: `repeat(${show.length}, minmax(0, 1fr))` }}><Facts hub={hub} slice={cut} show={show} h={tight ? Math.min(h - 46, 100) : h - 46} /></div></Part>
      {own && <Part label={t('overview.you')}><Mine hub={hub} tight={tight} /></Part>}
      <Part><Prep hub={hub} w={Math.min((h - 14) * 1.5, w * (tight ? 0.13 : 0.155))} h={h - 14} /></Part>
    </div>
  );
}
