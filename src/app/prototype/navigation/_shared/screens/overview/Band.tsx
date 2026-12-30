'use client';

// The band along the bottom of Statystyki's overview (WP-91), the same in all three versions: what the
// last round or week changed, the visitor's own numbers, the way into the match preparation (a radar on
// the visitor's next opponent) and a quiet door to every other page.

import { ChevronRight, FlaskConical } from 'lucide-react';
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
        <Big text={name} max={17} min={10} lines={2} className="ov-name !leading-tight" />
      </span>
    </To>
  );
}

const Bust = ({ heroId, w = 78, h = 104 }: { heroId: number; w?: number; h?: number }) => <span className="ov-bust" style={{ width: w, height: h }}><Figure heroId={heroId} w={640} face={[0.5, 0.36]} zoom={2.1} className="ov-melt" /></span>;

export type FactKey = 'record' | 'climb' | 'ban' | 'upset';
/** What a round, a week or the whole season changed. */
export function Facts({ hub, slice, show, phone }: { hub: Hub; slice: Slice; show: readonly FactKey[]; phone?: boolean }) {
  const at = usePlaces();
  return (
    <>
      {show.map((key) => {
        switch (key) {
          case 'record': {
            const r = freshRecord(hub, slice);
            return r && <Fact key={key} phone={phone} to={statsPage('rekordy')} picture={r.perf.heroId ? <Bust heroId={r.perf.heroId} /> : <Face p={r.perf.player} size={72} />} value={r.value} line={t('overview.newRecord', { label: r.label.toLowerCase() })} name={r.perf.player?.name ?? ''} />;
          }
          case 'climb': {
            const c = climbIn(hub, slice);
            return c && c.to - c.from >= 1 ? <Fact key={key} phone={phone} to={at.team(c.team) ?? statsPage('elo')} picture={<Crest x={c.team} size={80} />} value={`+${Math.round(c.to - c.from)}`} line={t('overview.climb')} name={c.team.name} /> : null;
          }
          case 'ban': {
            const b = mostBanned(slice);
            return b && <Fact key={key} phone={phone} to={statsPage('bohaterowie')} picture={<Bust heroId={b.heroId} />} value={`${b.bans}×`} line={t('overview.banned')} name={heroName(b.heroId)} />;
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

function Radar({ size, middle, heroes }: { size: number; middle: React.ReactNode; heroes: number[] }) {
  const s = Math.round(size * 0.2);
  return (
    <span className="ov-radar" style={{ width: size, height: size }}>
      <span className="ov-radar-sweep" />
      {heroes.map((h, k) => {
        const a = (k / heroes.length) * Math.PI * 2 - 1.1;
        const r = size * (k % 2 ? 0.41 : 0.35);
        // The blip lights as the sweep passes it (one turn takes 5 s, starting at the top).
        const turn = (((a + Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1;
        return <span key={h} className="ov-radar-blip" style={{ width: s, height: s, left: size / 2 + Math.cos(a) * r - s / 2, top: size / 2 + Math.sin(a) * r - s / 2, animationDelay: `${(turn - 1) * 5}s` }}><HeroIcon heroId={h} size={s} /></span>;
      })}
      <span className="absolute inset-0 grid place-items-center">{middle}</span>
    </span>
  );
}

/** Przygotowanie do meczu, on the visitor's next opponent if they have one. */
function Prep({ hub, size }: { hub: Hub; size: number }) {
  const season = useSeason();
  const team = usePersona().team;
  const next = team ? season.nextOf(team.id) : null;
  const rival = next && team ? season.opponent(next, team.id) : null;
  const theirs = rival ? hub.model.teamById.get(rival.id)?.heroPicks.filter((h) => h.heroId).slice(0, 5).map((h) => h.heroId) : null;
  const heroes = theirs?.length ? theirs : hub.d.heroes.map((h) => h.heroId);
  const w = next?.at ? words(next.at, season.zone) : null;
  return (
    <To to={rival && team ? { kind: 'prep', pair: [team.slug, rival.slug] } : { kind: 'prep' }} className="ov-cell group">
      <Radar size={size} heroes={heroes} middle={rival ? <TeamCrest team={rival} size={size * 0.3} /> : null} />
      <span className="min-w-0 flex-1">
        <Big text={t('places.prep')} max={20} min={12} lines={2} className="ov-name !leading-tight" style={{ color: 'var(--ink-heading)' }} />
        {rival
          ? <><span className="block mt-1.5 text-[16px] font-bold leading-tight">{t('common.vs')} {rival.name}</span>{w && <span className="block text-[13px]" style={MUTED}>{w.weekday}, {w.dateShort}, {w.time}</span>}</>
          : <span className="mt-1.5 inline-flex items-center gap-1 text-[14px] font-bold" style={MARK}>{t('overview.pickRival')}<ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>}
      </span>
    </To>
  );
}

function Mine({ hub, phone }: { hub: Hub; phone?: boolean }) {
  const at = usePlaces();
  const persona = usePersona();
  const me = mine(hub, persona);
  if (!me) return null;
  return (
    <To to={at.player(me.player)} className="ov-cell">
      <Face p={me.player} size={phone ? 76 : 84} ring="var(--accent)" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-tight" style={MUTED}>{me.player.role ? ROLE_LABEL[me.player.role] : ''}</span>
        {me.place && <span className="flex items-baseline gap-1.5"><span className="font-logik-extended-bold text-[36px] leading-[1.05] tabular-nums" style={MARK}>{me.place}.</span><span className="text-[14px]" style={MUTED}>{t('overview.ofPlayers', { n: me.of })}</span></span>}
        {me.best && <span className="block text-[13px] leading-snug"><b className="font-logik-extended-bold tabular-nums text-[16px]">{me.best.value}</b> <span style={MUTED}>{me.best.label.toLowerCase()}, {t('overview.recordPlace', { n: me.best.place })}</span></span>}
      </span>
    </To>
  );
}

/** A cell's heading on the band's line. */
const Named = ({ children, label, className }: { children: React.ReactNode; label?: string; className?: string }) => (
  <section className={cn('min-w-0 flex flex-col', className)}>
    <h2 className="h-[34px] pt-2.5 text-[13px] font-bold whitespace-nowrap" style={{ color: 'var(--ink-heading)', fontFamily: 'inherit' }}>{label ?? ' '}</h2>
    <div className="flex-1 min-h-0 flex items-center">{children}</div>
  </section>
);

export function Band({ hub, slice, label, show = ['record', 'climb', 'ban'], phone, low }: { hub: Hub; slice?: Slice; label?: string; show?: readonly FactKey[]; phone?: boolean; low?: boolean }) {
  const season = useSeason();
  const persona = usePersona();
  const own = !!mine(hub, persona);
  const cut = slice ?? hub.last;
  if (!cut) return null;
  const heading = label ?? sinceLabel(season.format, cut.key);
  if (phone) {
    return (
      <div className="flex flex-col gap-9">
        <section><h2 className="ov-phone-title">{heading}</h2><div className="grid gap-5 mt-4"><Facts hub={hub} slice={cut} show={show} phone /></div></section>
        {own && <section><h2 className="ov-phone-title">{t('overview.you')}</h2><div className="mt-4"><Mine hub={hub} phone /></div></section>}
        <Prep hub={hub} size={132} />
        <To to={{ kind: 'stats-advanced' }} className="ov-more"><FlaskConical className="w-5 h-5 mr-1.5" aria-hidden />{t('hub.advanced')}<ChevronRight className="w-4 h-4" aria-hidden /></To>
      </div>
    );
  }
  return (
    <div className="ov-band shrink-0 gap-x-7" style={{ height: low ? 146 : 172, gridTemplateColumns: own ? 'minmax(0, 2.9fr) minmax(0, 1.15fr) minmax(0, 1.5fr) auto' : 'minmax(0, 3.1fr) minmax(0, 1.5fr) auto' }}>
      <Named label={heading}><div className="grid gap-x-6 w-full" style={{ gridTemplateColumns: `repeat(${show.length}, minmax(0, 1fr))` }}><Facts hub={hub} slice={cut} show={show} /></div></Named>
      {own && <Named label={t('overview.you')}><Mine hub={hub} /></Named>}
      <Named><Prep hub={hub} size={low ? 98 : 118} /></Named>
      <Named><To to={{ kind: 'stats-advanced' }} className="group flex flex-col items-center gap-2 text-center w-[104px]"><FlaskConical className="w-6 h-6" style={MUTED} aria-hidden /><span className="ov-name text-[13px] leading-tight" style={MUTED}>{t('hub.advanced')}</span></To></Named>
    </div>
  );
}
