'use client';

// Scena's other stages (WP-91): Bohaterowie the five most contested heroes side by side, Osiągnięcia
// the rarest one in its ring, Elo the teams' lines over the season.

import React, { useMemo, useState } from 'react';
import { useIsLight, useSeason } from '../../context';
import { teamColor } from '../../fixtures/crests';
import { words } from '../../season/time';
import { t } from '../../text';
import { type EloLine } from './data';
import { Big, Crest, Face, Figure, heroName, Kicker, MARK, MUTED, StageHead, statsPage, TITLE, To, usePlaces, useTurn, useWarmFigures } from './kit';
import type { StageProps } from './StagesPeople';

// -- Bohaterowie: a line-up of heroes --------------------------------------------------------------------

/** Fourth, second, first, third, fifth: where each stands (percent), how wide and tall, how far back. */
const LINEUP = [
  { n: 3, x: 11, w: 27, h: 62, z: 1 }, { n: 1, x: 29, w: 32, h: 76, z: 2 }, { n: 0, x: 50, w: 44, h: 100, z: 3 }, { n: 2, x: 71, w: 32, h: 76, z: 2 }, { n: 4, x: 89, w: 27, h: 62, z: 1 },
] as const;

export function Bohaterowie({ hub, size, phone }: StageProps) {
  const heroes = hub.d.heroes;
  const line = (h: (typeof heroes)[number]) => [t('overview.picks', { n: h.picks }), t('overview.bans', { n: h.bans })].join(' · ');
  if (phone) {
    const [top, ...rest] = heroes;
    if (!top) return null;
    return (
      <div>
        <div className="relative" style={{ height: 340 }}>
          <div className="ov-side absolute inset-y-0 -right-6 w-[86%]"><Figure heroId={top.heroId} className="ov-shade" /></div>
          <div className="relative w-[62%] pt-2"><Big text={`${top.contest}×`} max={88} style={MARK} /><Big text={heroName(top.heroId)} max={26} lines={2} /><Kicker>{t('overview.inDraft')}<br />{t('overview.picks', { n: top.picks })}<br />{t('overview.bans', { n: top.bans })}</Kicker></div>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">{rest.map((h) => <div key={h.heroId} className="min-w-0"><div className="relative h-[110px]"><Figure heroId={h.heroId} w={640} /></div><Big text={`${h.contest}×`} max={22} /><Big text={heroName(h.heroId)} max={12} min={8} lines={2} className="!font-semibold" /></div>)}</div>
      </div>
    );
  }
  const foot = 122;
  return (
    <>
      <StageHead to={statsPage('bohaterowie')} link={t('overview.to.bohaterowie')}><Kicker>{t('overview.mostContested')}</Kicker></StageHead>
      <To to={statsPage('bohaterowie')} className="absolute inset-0 block">
        {LINEUP.map((p, i) => {
          const h = heroes[p.n];
          if (!h) return null;
          const first = p.n === 0;
          return (
            <React.Fragment key={h.heroId}>
              <span className="ov-up absolute block" style={{ left: `${p.x - p.w / 2}%`, width: `${p.w}%`, height: `calc((100% - ${foot}px) * ${p.h / 100} - 8px)`, bottom: foot, zIndex: p.z, ['--i' as string]: Math.abs(i - 2) * 2 }}>
                <span className="ov-floor" style={{ left: '10%', right: '10%', bottom: -14, height: 34 }} />
                <Figure heroId={h.heroId} w={first ? 1080 : 640} className="ov-shade" style={first ? undefined : { opacity: 0.92 }} />
              </span>
              <span className="ov-fade absolute bottom-0 block text-center" style={{ left: `${p.x - (first ? 13 : 9)}%`, width: `${first ? 26 : 18}%`, height: foot - 18, zIndex: 4 }}>
                <Big text={`${h.contest}×`} max={first ? 58 : 34} style={first ? MARK : undefined} className="!leading-none" />
                <Big text={heroName(h.heroId)} max={first ? 22 : 17} className="mt-1" />
                {size.w > 760 && <span className="block text-[13px]" style={MUTED}>{line(h)}</span>}
              </span>
            </React.Fragment>
          );
        })}
      </To>
    </>
  );
}

// -- Osiągnięcia: the rarest one, in its ring -------------------------------------------------------------

const METAL = [['#c98a55', '#c9d1db', '#f2c94c'], ['#9a5a2a', '#6b7685', '#a67c00']] as const;

function Ring({ d, tiers, light }: { d: number; tiers: readonly number[]; light: boolean }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const metal = METAL[light ? 1 : 0];
  return (
    <svg aria-hidden width={d} height={d} viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
      {tiers.map((n, k) => <circle key={k} cx={50} cy={50} r={r} fill="none" strokeWidth={4.4} stroke={n ? metal[k] : 'var(--line-strong)'} strokeDasharray={`${c / 3 - 2.4} ${c}`} strokeDashoffset={-(c / 3) * k - 1.2} />)}
    </svg>
  );
}

export function Osiagniecia({ hub, size, held, phone }: StageProps) {
  const at = usePlaces();
  const light = useIsLight();
  const list = hub.rare;
  const [i, pick] = useTurn('rare', list.length, 5000, held);
  useWarmFigures(list.map((x) => x.heroId), 1080);
  const a = list[i];
  if (!a) return null;
  const d = phone ? Math.min(size.w - 40, 300) : Math.min(size.h * 0.76, size.w * 0.44);
  const metal = METAL[light ? 1 : 0][a.tier];
  return (
    <>
      <StageHead to={phone ? undefined : statsPage('osiagniecia')} link={t('overview.to.osiagniecia')}>{!phone && <Kicker>{t('overview.reached', { n: hub.d.achievements.lit, all: hub.d.achievements.total })}</Kicker>}</StageHead>
      <div className={phone ? 'flex flex-col items-center gap-5 pt-14' : 'relative flex-1 min-h-0 flex items-center gap-[5%]'}>
        <div key={`r${a.state.a.id}`} className="ov-pop relative shrink-0" style={{ width: d, height: d, marginTop: phone ? 0 : size.h * 0.06 }}>
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${metal} 30%, transparent), transparent 92%)` }} />
          <Ring d={d} tiers={a.state.byTier} light={light} />
          <span className="absolute" style={{ left: '-3%', right: '-3%', bottom: '3%', height: '114%' }}><Figure heroId={a.heroId} className="ov-shade" /></span>
        </div>
        {/* The list keeps its place whatever is above it, so pointing at a row never moves the rows. */}
        <div className={phone ? 'w-full flex flex-col gap-6' : 'min-w-0 flex-1 self-stretch flex flex-col gap-[5%] pb-[2%]'}>
        <div key={a.state.a.id} className="ov-up min-w-0 w-full" style={phone ? undefined : { flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <Big text={a.state.a.name} max={phone ? 32 : Math.min(size.h * 0.12, 84)} min={18} lines={2} />
          <p className="mt-1.5" style={{ ...MUTED, fontSize: phone ? 15 : 18 }}>{a.text}</p>
          <To to={at.player(a.holder.player)} className="mt-6 flex items-center gap-4">
            <Face p={a.holder.player} size={phone ? 80 : Math.min(128, size.h * 0.18)} ring={metal} />
            <span className="min-w-0 flex-1"><Big text={a.holder.player.name} max={phone ? 26 : 42} className="ov-name" />{a.holder.player.team && <span className="block text-[15px]">{a.holder.player.team.name}</span>}<span className="block text-[15px]" style={MUTED}>{a.holders}</span></span>
          </To>
        </div>
          {list.length > 1 && (
            <ul style={{ borderTop: '1px solid var(--line)', maxWidth: 680 }}>
              {list.map((x, k) => (
                <li key={x.state.a.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <button type="button" aria-pressed={k === i} onClick={() => pick(k)} onMouseEnter={() => pick(k)} onFocus={() => pick(k)} className="ov-rare w-full flex items-center gap-3 text-left" style={{ minHeight: phone ? 48 : Math.max(30, Math.min(48, size.h * 0.062)) }}>
                    <span aria-hidden className="w-3 h-3 rounded-full shrink-0" style={{ background: METAL[light ? 1 : 0][x.tier] }} />
                    <span className="font-bold text-[15px] flex-1 min-w-0">{x.state.a.name}</span>
                    <span className="text-[14px]" style={MUTED}>{x.holder.player.name}</span>
                    <Face p={x.holder.player} size={size.h < 560 && !phone ? 24 : 30} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

// -- Elo: the teams' lines over the season ----------------------------------------------------------------

/** Names at the line ends, pushed apart so none covers another. */
function spread(ys: number[], gap: number, top: number, bottom: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap);
  const over = order.length ? order[order.length - 1].y - bottom : 0;
  if (over > 0) { order[order.length - 1].y -= over; for (let k = order.length - 2; k >= 0; k--) order[k].y = Math.min(order[k].y, order[k + 1].y - gap); }
  const out = [...ys];
  for (const o of order) out[o.i] = Math.max(top, o.y);
  return out;
}

export function Elo({ hub, size, phone }: StageProps) {
  const at = usePlaces();
  const season = useSeason();
  const light = useIsLight();
  const [hot, setHot] = useState<string | null>(null);
  const lines = useMemo(() => hub.elo.slice(0, phone ? 5 : 6), [hub, phone]);
  const W = size.w;
  const H = phone ? 380 : size.h - 40;
  const side = phone ? 104 : Math.min(300, W * 0.27);
  const top = 16;
  const bottom = H - 34;
  const right = W - side;
  // One step per round or week, evenly apart; a season's first round shows each team's games instead.
  const drawn = lines.map((l) => l.ends ?? l.points.map((p) => p.r));
  const steps = Math.max(...drawn.map((d) => d.length)) - 1;
  const all = drawn.flat();
  const pad = (Math.max(...all) - Math.min(...all)) * 0.05 + 2;
  const [lo, hi] = [Math.min(...all) - pad, Math.max(...all) + pad];
  const tail = phone ? 26 : 60;
  const end = right - tail;
  const x = (k: number) => 44 + (k / Math.max(1, steps)) * (end - 44);
  const y = (v: number) => bottom - ((v - lo) / Math.max(1, hi - lo)) * (bottom - top);
  const path = (l: EloLine) => {
    const d = drawn[lines.indexOf(l)];
    const bend = (end - 44) / Math.max(1, steps) * 0.42;
    return d.map((v, k) => (k ? `C${(x(k - 1) + bend).toFixed(1)} ${y(d[k - 1]).toFixed(1)} ${(x(k) - bend).toFixed(1)} ${y(v).toFixed(1)} ${x(k).toFixed(1)} ${y(v).toFixed(1)}` : `M${x(0)} ${y(v).toFixed(1)}`)).join('') + (d.length - 1 < steps ? `L${end} ${y(l.rating).toFixed(1)}` : '');
  };
  const color = (l: EloLine) => { const own = season.team(l.team.id); const c = own ? teamColor(own) : 'var(--accent)'; return light ? `color-mix(in srgb, ${c} 74%, #000)` : c; };
  const step = hi - lo > 160 ? 50 : hi - lo > 70 ? 25 : 10;
  const grid = Array.from({ length: 12 }, (_, k) => Math.ceil(lo / step) * step + k * step).filter((v) => v < hi);
  const every = Math.ceil((hub.slices.length * (hub.unit === 'week' ? 58 : 34)) / Math.max(1, end - 44));
  const ticks = lines[0]?.ends ? hub.slices.map((s, k) => ({ short: s.short, at: x(k + 1) })).filter((_, k, list) => (list.length - 1 - k) % every === 0) : [];
  const labels = spread(lines.map((l) => y(l.rating)), Math.min(phone ? 54 : 84, (bottom - top + 20) / lines.length), top + 8, bottom);
  const crest = Math.min(phone ? 40 : 64, ((bottom - top) / lines.length) * 0.8);
  return (
    <>
      {!phone && <StageHead to={statsPage('elo')} link={t('overview.to.elo')}><Kicker>{t('overview.eloLine')}</Kicker></StageHead>}
      <div className="relative" style={{ height: H, marginTop: phone ? 0 : 8 }}>
        <svg aria-hidden width={W} height={H} className="absolute inset-0 overflow-visible">
          {grid.map((v) => <g key={v}><line x1={44} x2={end} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={36} y={y(v) + 4} textAnchor="end" fontSize={12} fill="var(--ink-muted)" className="tabular-nums">{v}</text></g>)}
          {ticks.map((k) => <text key={k.short} x={k.at} y={H - 8} textAnchor="middle" fontSize={13} fill="var(--ink-muted)">{k.short}</text>)}
          {[...lines].reverse().map((l) => {
            const first = l === lines[0];
            const lit = hot ? hot === l.team.id : true;
            return (
              <g key={l.team.id} className="ov-fade" style={{ transition: 'opacity 160ms', opacity: lit ? 1 : 0.16 }}>
                <path d={path(l)} fill="none" stroke={color(l)} strokeWidth={first || hot === l.team.id ? 5 : 2.6} strokeLinejoin="round" strokeLinecap="round" />
                <path d={`M${end} ${y(l.rating)} C${end + tail * 0.56} ${y(l.rating)} ${right - tail * 0.46} ${labels[lines.indexOf(l)]} ${right + 4} ${labels[lines.indexOf(l)]}`} fill="none" stroke={color(l)} strokeWidth={first ? 5 : 2.6} opacity={0.6} />
              </g>
            );
          })}
        </svg>
        {lines.map((l, k) => (
          <To key={l.team.id} to={at.team(l.team)} onMouseEnter={() => setHot(l.team.id)} onMouseLeave={() => setHot(null)} className="ov-fade absolute flex items-center gap-3" style={{ left: right + 12, width: side - 12, top: labels[k] - crest / 2, height: crest, opacity: hot && hot !== l.team.id ? 0.4 : 1, transition: 'opacity 160ms' }}>
            <Crest x={l.team} size={crest} />
            <span className="min-w-0 flex-1">
              {!phone && <Big text={l.team.name} max={k ? 17 : 21} min={11} className="ov-name" />}
              <Big text={String(Math.round(l.rating))} max={phone ? 17 : k ? 22 : 32} min={12} style={k ? TITLE : MARK} className="!leading-none" />
            </span>
          </To>
        ))}
      </div>
    </>
  );
}
