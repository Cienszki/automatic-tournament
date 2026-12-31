'use client';

// The way into Przygotowanie do meczu, the last part of the overview's bottom band, in five versions the
// owner chooses from in the picker ("Przygotowanie", `&x-prep=N`). Each says one thing about the visitor's next
// match; without a team of theirs it is the season's next match, and after the season its two strongest teams.

import React from 'react';
import { winProb } from '@/features/stats/domain/season';
import { usePersona, useSeason } from '../../context';
import { HeroIcon, TeamCrest } from '../../pieces/basics';
import type { Season } from '../../season/season';
import { words } from '../../season/time';
import { t } from '../../text';
import type { Hub } from './data';
import { Big, Figure, heroName, MARK, MUTED, To } from './kit';

export const PREPS = ['Radar', 'Pojedynek', 'Trzech bohaterów', 'Główny bohater', 'Szanse'] as const;
type Team = NonNullable<ReturnType<Season['team']>>;
interface Match { a: Team; b: Team; /** The first team is the visitor's. */ own: boolean; when: { day: string; time: string } | null; heroes: { heroId: number; games: number; wins: number }[] }

function useMatch(hub: Hub): Match | null {
  const season = useSeason();
  const mine = usePersona().team;
  const next = mine ? season.nextOf(mine.id) : null;
  const rival = next && mine ? season.opponent(next, mine.id) : null;
  const m = rival ? next : season.nextMatch;
  const own = !!(rival && mine);
  let [a, b] = own ? [mine!, rival!] : [season.team(m?.a ?? undefined), season.team(m?.b ?? undefined)];
  const known = !!(a && b);
  if (!known) [a, b] = [season.team(hub.elo[0]?.team.id), season.team(hub.elo[1]?.team.id)];
  if (!a || !b) return null;
  const w = known && m?.at ? words(m.at, season.zone) : null;
  const heroes = (hub.model.teamById.get(b.id)?.heroPicks ?? []).filter((h) => h.heroId);
  return { a, b, own, when: w && { day: `${w.weekday}, ${w.dateShort}`, time: w.time }, heroes };
}
interface Props { m: Match; hub: Hub; h: number; w: number }
const When = ({ m }: { m: Match }) => (m.when ? <span className="block text-[14px] leading-snug" style={MUTED}>{m.when.day}, {m.when.time}</span> : null);
/** Who it is about: the opponent alone for a player, both teams for anybody else. */
const Who = ({ m, max = 24 }: { m: Match; max?: number }) => <Big text={m.own ? `${t('common.vs')} ${m.b.name}` : `${m.a.name} ${t('common.vs')} ${m.b.name}`} max={max} min={11} lines={2} className="ov-name !leading-tight" />;

// -- 1. Radar: seen straight from above, the opponent in the middle, four of their heroes around ---------

const TURN_S = 6;
function Radar({ m, hub, h, w }: Props) {
  const size = Math.min(h, w * 0.42);
  const icon = size * 0.19;
  const heroes = (m.heroes.length ? m.heroes : hub.d.heroes).slice(0, 4);
  return (
    <span className="flex items-center gap-6 w-full">
      <span className="ov-radar" style={{ width: size, height: size }}>
        <span className="ov-radar-sweep" />
        {heroes.map((x, k) => {
          const deg = 45 + k * 90;
          const a = ((deg - 90) * Math.PI) / 180;
          return <span key={x.heroId} className="ov-radar-blip" style={{ width: icon, height: icon, left: size / 2 + Math.cos(a) * size * 0.355 - icon / 2, top: size / 2 + Math.sin(a) * size * 0.355 - icon / 2, animationDelay: `${(deg / 360 - 1) * TURN_S}s` }}><HeroIcon heroId={x.heroId} size={icon} /></span>;
        })}
        <span className="absolute inset-0 grid place-items-center"><TeamCrest team={m.b} size={size * 0.27} /></span>
      </span>
      <span className="min-w-0 flex-1"><Who m={m} /><When m={m} /></span>
    </span>
  );
}

// -- 2. Pojedynek: the two crests and the hour between them ---------------------------------------------

function Pojedynek({ m, h, w }: Props) {
  const crest = Math.min(h - 34, w * 0.25, 116);
  const side = (x: Team) => <span className="min-w-0 text-center"><span className="grid place-items-center"><TeamCrest team={x} size={crest} /></span><Big text={x.name} max={16} min={9} className="ov-name mt-2" /></span>;
  return (
    <span className="grid items-center w-full" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', gap: 14 }}>
      {side(m.a)}
      <span className="text-center pb-6">
        <span className="block font-logik-extended-bold tabular-nums leading-none" style={{ ...MARK, fontSize: w < 360 ? 26 : 38 }}>{m.when?.time ?? t('common.vs')}</span>
        {m.when && <span className="block mt-1.5 text-[13px]" style={MUTED}>{m.when.day}</span>}
      </span>
      {side(m.b)}
    </span>
  );
}

// -- 3. Trzech bohaterów: what the opponent picks most ----------------------------------------------------

function Trzech({ m, hub, h, w }: Props) {
  const list = m.heroes.length ? m.heroes.slice(0, 3).map((x) => ({ id: x.heroId, n: x.games })) : hub.d.heroes.slice(0, 3).map((x) => ({ id: x.heroId, n: x.picks }));
  return (
    <span className="flex items-center gap-5 w-full">
      <span className="min-w-0" style={{ width: '36%' }}><Big text={m.heroes.length ? m.b.name : t('overview.mostContested')} max={22} min={11} lines={2} className="ov-name !leading-tight" />{m.heroes.length > 0 && <span className="block mt-1 text-[14px] leading-snug" style={MUTED}>{t('overview.theirPicks')}</span>}</span>
      <span className="flex-1 min-w-0 grid grid-cols-3 gap-2">
        {list.map((x) => (
          <span key={x.id} className="min-w-0 text-center">
            <span className="relative block" style={{ height: h - 28 }}><span className="ov-floor" style={{ left: '8%', right: '8%', bottom: -7, height: 18 }} /><Figure heroId={x.id} w={640} wide={w < 380 ? 1.1 : 1} className="ov-shade" /></span>
            <span className="block pt-1.5 text-[13px] font-bold whitespace-nowrap">{t('overview.games', { n: x.n })}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

// -- 4. Główny bohater: the opponent's one hero to think about --------------------------------------------

function Glowny({ m, hub, h, w }: Props) {
  const top = m.heroes[0];
  const id = top?.heroId ?? hub.d.heroes[0]?.heroId ?? 0;
  return (
    <span className="flex items-center gap-5 w-full">
      <span className="relative shrink-0" style={{ width: Math.min(h * 1.1, w * 0.4), height: h }}><span className="ov-floor" style={{ left: '6%', right: '6%', bottom: -8, height: 22 }} /><Figure heroId={id} w={640} className="ov-shade" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 mb-1.5"><TeamCrest team={m.b} size={28} /><span className="text-[14px] leading-tight">{m.b.name}</span></span>
        <Big text={heroName(id)} max={30} min={13} lines={2} className="ov-name !leading-[1.05]" />
        {top && <span className="block mt-1 text-[14px] leading-snug" style={MUTED}>{t('overview.games', { n: top.games })}, {t('overview.wins', { n: top.wins })}</span>}
      </span>
    </span>
  );
}

// -- 5. Szanse: what the Elo table says about the match -----------------------------------------------------

function Szanse({ m, hub, w }: Props) {
  const elo = (x: Team) => hub.elo.find((l) => l.team.id === x.id)?.rating ?? 1500;
  const chance = Math.round(winProb(elo(m.a), elo(m.b)) * 100);
  const big = w < 380 ? 30 : 42;
  const first = m.own || chance >= 50;
  const side = (x: Team, n: number, lit: boolean, end?: boolean) => (
    <span className={`flex items-center gap-3 min-w-0 ${end ? 'flex-row-reverse text-right' : ''}`}>
      <TeamCrest team={x} size={w < 380 ? 44 : 60} />
      <span className="min-w-0 flex-1"><span className="block font-logik-extended-bold tabular-nums leading-none" style={{ fontSize: big, color: lit ? 'var(--mark)' : 'var(--ink-title)' }}>{n}%</span><Big text={x.name} max={15} min={9} className={end ? 'ov-name mt-1 text-right' : 'ov-name mt-1'} /></span>
    </span>
  );
  return (
    <span className="block w-full">
      <span className="grid grid-cols-2 gap-6">{side(m.a, chance, first)}{side(m.b, 100 - chance, !first, true)}</span>
      <span className="ov-odds mt-3"><i style={{ flexGrow: chance, background: first ? 'var(--mark)' : 'var(--line-strong)' }} /><i style={{ flexGrow: 100 - chance, background: first ? 'var(--line-strong)' : 'var(--mark)' }} /></span>
      <span className="block mt-2 text-[13px]" style={MUTED}>{t('overview.chance')}</span>
    </span>
  );
}

const VERSIONS = [Radar, Pojedynek, Trzech, Glowny, Szanse];
export function Prep({ version, ...props }: { version: number; hub: Hub; h: number; w: number }) {
  const m = useMatch(props.hub);
  const Version = VERSIONS[version - 1] ?? Radar;
  return <To to={m ? { kind: 'prep', pair: [m.a.slug, m.b.slug] } : { kind: 'prep' }} aria-label={t('places.prep')} className="ov-cell w-full">{m ? <Version {...props} m={m} /> : <Big text={t('overview.pickRival')} max={22} />}</To>;
}
