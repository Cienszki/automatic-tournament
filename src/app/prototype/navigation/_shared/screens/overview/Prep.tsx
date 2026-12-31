'use client';

// The way into Przygotowanie do meczu, the last part of the overview's bottom band: a radar that finds the
// next opponent's heroes, in five versions the owner chooses from in the picker ("Radar", `&x-prep=N`). Without a
// team of the visitor's it is the season's next match, and after the season its two strongest teams.

import React, { useEffect, useState } from 'react';
import { usePersona, useSeason } from '../../context';
import { useReducedMotion } from '../../nav';
import { TeamCrest, useBox } from '../../pieces/basics';
import type { Season } from '../../season/season';
import { words } from '../../season/time';
import { t } from '../../text';
import type { Hub } from './data';
import { Big, Figure, heroName, MUTED, To, useWarmFigures } from './kit';

export const PREPS = ['Tarcza', 'Ćwiartka', 'Sonar', 'Namiar', 'Sylwetki'] as const;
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
interface Props { m: Match; heroes: number[]; /** The whole part of the band, in pixels. */ w: number; h: number; label?: string }

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const polar = (cx: number, cy: number, r: number, deg: number) => ({ x: cx + Math.cos(rad(deg)) * r, y: cy + Math.sin(rad(deg)) * r });

/** The scope's fine lines: a double rim with degree marks, inner rings, a cross. Angles from the top, clockwise. */
function Lines({ cx, cy, r, w, h, rings = [0.36, 0.68], cross = 4 }: { cx: number; cy: number; r: number; w: number; h: number; rings?: number[]; cross?: number }) {
  return (
    <svg aria-hidden width={w} height={h} className="absolute inset-0" fill="none" stroke="var(--mark)">
      <circle cx={cx} cy={cy} r={r - 1} strokeOpacity={0.75} strokeWidth={1.5} />
      {rings.map((k) => <circle key={k} cx={cx} cy={cy} r={r * k} strokeOpacity={0.28} />)}
      {Array.from({ length: cross }, (_, k) => { const [p, q] = [polar(cx, cy, r * rings[0], (k * 360) / cross), polar(cx, cy, r * 0.93, (k * 360) / cross)]; return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeOpacity={0.22} />; })}
      {Array.from({ length: 72 }, (_, k) => { const [p, q] = [polar(cx, cy, r - 1, k * 5), polar(cx, cy, r * (k % 6 ? 0.965 : 0.93), k * 5)]; return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeOpacity={k % 6 ? 0.4 : 0.8} />; })}
    </svg>
  );
}
const disc = (cx: number, cy: number, r: number): React.CSSProperties => ({ left: cx - r, top: cy - r, width: r * 2, height: r * 2 });

/** A hero found: their face in a lens, bright when the beam comes and slowly dimming after it. */
function Contact({ heroId, x, y, size, at, every }: { heroId: number; x: number; y: number; size: number; /** Seconds into the turn. */ at: number; every: number }) {
  const time = { animationDelay: `${at - every}s`, animationDuration: `${every}s` };
  return (
    <span className="absolute" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      <span className="ov-ping" style={time} />
      <span className="ov-contact" style={time}><Figure heroId={heroId} w={640} face={[0.5, 0.46]} zoom={3.1} /></span>
    </span>
  );
}

/** The part's words, on its left; the scope has the rest. */
function Words({ label, width, over = 0, children }: { label?: string; width: number; /** How far the heading may reach past the words, where the scope is still low. */ over?: number; children: React.ReactNode }) {
  return <span className="absolute left-0 inset-y-0 flex flex-col z-10" style={{ width }}>{label && <h2 className="ov-prep-label" style={{ width: width + over }}><Big text={label} max={14} min={9} style={{ fontFamily: 'inherit', fontWeight: 700, color: 'inherit' }} className="!leading-6" /></h2>}<span className="flex-1 min-h-0 flex flex-col justify-center pb-3">{children}</span></span>;
}
const Next = ({ m }: { m: Match }) => (
  <>
    {m.own ? <Big text={`${t('common.vs')} ${m.b.name}`} max={25} min={9} lines={2} className="ov-name !leading-[1.1]" /> : <><Big text={m.a.name} max={21} min={9} className="ov-name" /><Big text={`${t('common.vs')} ${m.b.name}`} max={21} min={9} className="ov-name" /></>}
    {m.when && <span className="block mt-1 text-[14px] leading-snug" style={MUTED}><span className="whitespace-nowrap">{m.when.day},</span> {m.when.time}</span>}
  </>
);

// -- 1. Tarcza: the whole scope, the opponent in the middle -----------------------------------------------

function Tarcza({ m, heroes, w, h, label }: Props) {
  const r = Math.min(h / 2 - 7, w * 0.29);
  const [cx, cy] = [w - r - 2, h / 2];
  return (
    <>
      <Words label={label} width={w - r * 2 - 24}><Next m={m} /></Words>
      <span className="ov-scope" style={disc(cx, cy, r)}><span className="ov-beam" style={{ animationDuration: '6s' }} /></span>
      <Lines cx={cx} cy={cy} r={r} w={w} h={h} />
      {heroes.slice(0, 4).map((id, k) => { const deg = 45 + k * 90; const p = polar(cx, cy, r * 0.68, deg); return <Contact key={id} heroId={id} {...p} size={r * 0.43} at={(deg / 360) * 6} every={6} />; })}
      <span className="absolute grid place-items-center" style={disc(cx, cy, r * 0.36)}><TeamCrest team={m.b} size={r * 0.42} /></span>
    </>
  );
}

// -- 2. Ćwiartka: a quarter of a much larger scope, from the corner ----------------------------------------

function Cwiartka({ m, heroes, w, h, label }: Props) {
  const r = Math.min(h - 8, w * 0.56);
  const [cx, cy] = [w, h];
  const spots = [{ deg: -76, d: 0.76 }, { deg: -45, d: 0.79 }, { deg: -14, d: 0.76 }];
  return (
    <>
      <Words label={label} width={w - r - 18} over={r * 0.24}><Next m={m} /></Words>
      <span className="absolute inset-0 overflow-hidden">
        <span className="ov-scope" style={disc(cx, cy, r)}><span className="ov-beam ov-beam-quarter" /></span>
        <Lines cx={cx} cy={cy} r={r} w={w} h={h} rings={[0.48]} cross={24} />
      </span>
      {heroes.slice(0, 3).map((id, k) => { const p = polar(cx, cy, r * spots[k].d, spots[k].deg); return <Contact key={id} heroId={id} {...p} size={r * 0.29} at={((spots[k].deg + 90) / 90) * 3} every={4.5} />; })}
      <span className="absolute grid place-items-center" style={{ right: r * 0.04, bottom: r * 0.05, width: r * 0.32, height: r * 0.32 }}><TeamCrest team={m.b} size={r * 0.3} /></span>
    </>
  );
}

// -- 3. Sonar: no beam, waves from the opponent; each hero answers as a wave reaches them -----------------

const WAVE_S = 7.5;
function Sonar({ m, heroes, w, h, label }: Props) {
  const reach = Math.min(h * 1.02, w * 0.38);
  const [cx, cy] = [w - reach * 0.86, h / 2];
  const spots = [{ x: -0.62, y: -0.2 }, { x: 0.6, y: 0.2 }, { x: 0.36, y: -0.3 }, { x: -0.36, y: 0.29 }];
  return (
    <>
      <Words label={label} width={w - reach * 1.72 - 8}><Next m={m} /></Words>
      <span className="ov-sea absolute inset-y-0 overflow-hidden" style={{ left: cx - reach, width: reach * 1.86 }}>
        {[0, 1, 2].map((k) => <span key={k} className="ov-wave" style={{ ...disc(reach, cy, reach), animationDuration: `${WAVE_S}s`, animationDelay: `${-k * (WAVE_S / 3)}s` }} />)}
      </span>
      {heroes.slice(0, 4).map((id, k) => { const s = spots[k]; return <Contact key={id} heroId={id} x={cx + s.x * reach} y={cy + s.y * reach} size={reach * 0.23} at={(Math.hypot(s.x, s.y) * WAVE_S) % (WAVE_S / 3)} every={WAVE_S / 3} />; })}
      <span className="absolute grid place-items-center" style={disc(cx, cy, reach * 0.17)}><TeamCrest team={m.b} size={reach * 0.3} /></span>
    </>
  );
}

// -- 4. Namiar: the beam goes from one mark to the next, and what it finds stands in the middle -----------

const MARKS = [38, 112, 171, 248, 316];
function Namiar({ m, heroes, w, h, label }: Props) {
  const reduced = useReducedMotion();
  const [held, setHeld] = useState(false);
  const n = Math.min(heroes.length, MARKS.length);
  // Counts up for ever, so the beam always turns the same way.
  const [k, setK] = useState(0);
  useEffect(() => {
    if (held || reduced || n < 2) return;
    const timer = window.setTimeout(() => setK((x) => x + 1), 3400);
    return () => window.clearTimeout(timer);
  }, [k, held, reduced, n]);
  useWarmFigures(heroes, 640);
  const i = n ? k % n : 0;
  const angle = Math.floor(k / Math.max(1, n)) * 360 + MARKS[i];
  const id = heroes[i] ?? 0;
  const use = m.heroes.find((x) => x.heroId === id);
  const r = Math.min(h / 2 - 7, w * 0.29);
  const [cx, cy] = [w - r - 2, h / 2];
  return (
    <span className="absolute inset-0" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
      <Words label={label} width={w - r * 2 - 24}>
        <span className="flex items-center gap-2 mb-1.5"><TeamCrest team={m.b} size={24} /><Big text={m.b.name} max={15} min={9} style={{ fontFamily: 'inherit', color: 'var(--ink)' }} /></span>
        <span key={id} className="ov-fade block"><Big text={heroName(id)} max={28} min={11} lines={2} className="ov-name !leading-[1.08]" />{use && <span className="block mt-0.5 text-[14px]" style={MUTED}>{t('overview.games', { n: use.games })}</span>}</span>
      </Words>
      <span className="ov-scope" style={disc(cx, cy, r)}><span className="ov-aim" style={{ transform: `rotate(${angle}deg)` }} /></span>
      <Lines cx={cx} cy={cy} r={r} w={w} h={h} rings={[0.72]} cross={0} />
      {MARKS.slice(0, n).map((deg, j) => { const p = polar(cx, cy, r * 0.85, deg); return <span key={deg} className="ov-mark" data-on={j === i ? '' : undefined} style={{ left: p.x - 9, top: p.y - 9 }}><i /></span>; })}
      <span key={id} className="ov-up absolute" style={{ left: cx - r * 0.66, top: cy - r * 0.72, width: r * 1.32, height: r * 1.36 }}><span className="ov-floor" style={{ left: '12%', right: '12%', bottom: -6, height: 18 }} /><Figure heroId={id} w={640} className="ov-shade" /></span>
    </span>
  );
}

// -- 5. Sylwetki: three shapes on the horizon; the beam shows who they are ----------------------------------

const SHADOWS = [{ x: -0.6, at: 0.17 }, { x: 0, at: 0.5 }, { x: 0.6, at: 0.83 }];
function Sylwetki({ m, heroes, w, h, label }: Props) {
  const r = Math.min(h - 8, w * 0.325);
  const [cx, cy] = [w - r - 2, h - 1];
  const tall = r * 0.74;
  return (
    <>
      <Words label={label} width={w - r * 2 - 20} over={r * 0.4}><Next m={m} /></Words>
      <span className="absolute inset-0 overflow-hidden">
        <span className="ov-scope" style={disc(cx, cy, r)}><span className="ov-beam ov-beam-half" /></span>
        <Lines cx={cx} cy={cy} r={r} w={w} h={h} rings={[0.4, 0.7]} cross={12} />
      </span>
      {[1, 0, 2].map((k, order) => {
        const id = heroes[order];
        const s = SHADOWS[k];
        const time = { animationDelay: `${s.at * 4 - 6}s` };
        return id ? <span key={id} className="absolute" style={{ left: cx + s.x * r - tall * 0.4, top: h - tall - 7, width: tall * 0.8, height: tall }}><span className="ov-dark"><Figure heroId={id} w={640} wide={1.1} /></span><span className="ov-lit" style={time}><Figure heroId={id} w={640} wide={1.1} /></span></span> : null;
      })}
    </>
  );
}

const VERSIONS = [Tarcza, Cwiartka, Sonar, Namiar, Sylwetki];
export function Prep({ version, hub, phone }: { version: number; hub: Hub; phone?: boolean }) {
  const m = useMatch(hub);
  const [ref, box] = useBox<HTMLSpanElement>();
  const Version = VERSIONS[version - 1] ?? Tarcza;
  const heroes = (m?.heroes.length ? m.heroes : hub.d.heroes).map((x) => x.heroId).slice(0, 5);
  return (
    <To to={m ? { kind: 'prep', pair: [m.a.slug, m.b.slug] } : { kind: 'prep' }} aria-label={t('places.prep')} className={phone ? 'ov-prep ov-prep-phone' : 'ov-prep'}>
      <span ref={ref} className="absolute inset-0 block">{box.w > 0 && m && <Version m={m} heroes={heroes} w={box.w} h={box.h} label={phone ? undefined : t('places.prep')} />}</span>
    </To>
  );
}
