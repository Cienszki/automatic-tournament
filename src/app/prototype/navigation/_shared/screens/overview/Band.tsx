'use client';

// The band along the bottom of Statystyki's overview (WP-91), in three parts: what the last round or
// week changed, the visitor's own numbers and the way into the match preparation (Prep.tsx).

import React from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../context';
import type { Place } from '../../places';
import { t } from '../../text';
import { climbIn, freshRecord, mine, mostBanned, upsetIn, type Hub, type Slice } from './data';
import { Big, Crest, Face, Figure, heroName, MARK, MUTED, statsPage, To, usePlaces } from './kit';
import { Prep } from './Prep';
import { sinceLabel } from './words';

/** One fact: a picture, its number and who it is about. */
function Fact({ to, picture, value, line, name, phone }: { to?: Place; picture: React.ReactNode; value: string; line: string; name: string; phone?: boolean }) {
  return (
    <To to={to} className="ov-cell">
      {picture}
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-tight" style={MUTED}>{line}</span>
        <Big text={value} max={phone ? 34 : 36} min={16} className="!leading-[1.05]" />
        <Big text={name} max={17} min={9} lines={2} className="ov-name !leading-tight" />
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

export function Band({ hub, show = ['record', 'climb', 'ban'], phone, low, w = 1600, prep }: { hub: Hub; show?: readonly FactKey[]; phone?: boolean; low?: boolean; /** The band's width. */ w?: number; /** Which drawing of the match preparation (Prep.tsx). */ prep: number }) {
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
        <section><h2 className="ov-phone-title">{t('places.prep')}</h2><div className="mt-4"><Prep hub={hub} version={prep} w={350} h={150} /></div></section>
      </div>
    );
  }
  const h = low ? 158 : 204;
  const tight = w < 1440;
  return (
    <div className="ov-band shrink-0" style={{ height: h, gridTemplateColumns: own ? (tight ? 'minmax(0, 2.4fr) minmax(0, 1.05fr) minmax(0, 1.65fr)' : 'minmax(0, 2.6fr) minmax(0, 1.05fr) minmax(0, 1.6fr)') : 'minmax(0, 2.2fr) minmax(0, 1.4fr)' }}>
      <Part label={heading}><div className="grid gap-x-5 w-full" style={{ gridTemplateColumns: `repeat(${show.length}, minmax(0, 1fr))` }}><Facts hub={hub} slice={cut} show={show} h={tight ? Math.min(h - 46, 82) : h - 46} /></div></Part>
      {own && <Part label={t('overview.you')}><Mine hub={hub} tight={tight} /></Part>}
      <Part label={t('places.prep')}><Prep hub={hub} version={prep} h={h - 46} w={w * (own ? (tight ? 0.27 : 0.255) : 0.35)} /></Part>
    </div>
  );
}
