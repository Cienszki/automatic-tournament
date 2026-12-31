'use client';

// The way into Przygotowanie do meczu, the last part of the overview's bottom band: half a radar with three
// heroes as dark shapes, which its beam shows for a while (the owner's choice, "Sylwetki"). The heroes are those the
// visitor's next opponent plays most; for anybody else those of the season's next match, and after the season of
// its strongest teams. The words speak of the tool, never of that one match: it is open for every pair of teams.

import { ChevronRight } from 'lucide-react';
import React from 'react';
import { usePersona, useSeason } from '../../context';
import { useBox } from '../../pieces/basics';
import type { Place } from '../../places';
import { t } from '../../text';
import type { Hub } from './data';
import { Big, Figure, MARK, To } from './kit';

/** Whose heroes stand on the radar, and the pair the tool opens on (a player's own next match). */
function useSubject(hub: Hub): { heroes: number[]; to: Place } {
  const season = useSeason();
  const mine = usePersona().team;
  const next = mine ? season.nextOf(mine.id) : null;
  const rival = next && mine ? season.opponent(next, mine.id) : null;
  const other = rival?.id ?? season.nextMatch?.b ?? hub.elo[1]?.team.id;
  const picks = (hub.model.teamById.get(other ?? '')?.heroPicks ?? []).filter((h) => h.heroId);
  return { heroes: (picks.length >= 3 ? picks : hub.d.heroes).slice(0, 3).map((h) => h.heroId), to: mine && rival ? { kind: 'prep', pair: [mine.slug, rival.slug] } : { kind: 'prep' } };
}

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const polar = (cx: number, cy: number, r: number, deg: number) => ({ x: cx + Math.cos(rad(deg)) * r, y: cy + Math.sin(rad(deg)) * r });

/** The scope's fine lines: a double rim with degree marks, inner rings, a cross. Angles from the top, clockwise. */
function Lines({ cx, cy, r, w, h}: { cx: number; cy: number; r: number; w: number; h: number }) {
  const [rings, cross] = [[0.4, 0.7], 12];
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

/** Where each shape stands (in radii from the middle), and when in the beam's way it is lit. */
const SHADOWS = [{ x: -0.6, at: 0.17 }, { x: 0, at: 0.5 }, { x: 0.6, at: 0.83 }];
export function Prep({ hub, phone }: { hub: Hub; phone?: boolean }) {
  const { heroes, to } = useSubject(hub);
  const [ref, { w, h }] = useBox<HTMLSpanElement>();
  // The words keep 150 px, so that the title never breaks inside a word.
  const r = Math.min(h - 8, w * 0.325, (w - 168) / 2);
  const [cx, cy] = [w - r - 2, h - 1];
  const tall = r * 0.74;
  return (
    <To to={to} aria-label={t('places.prep')} className={phone ? 'ov-prep ov-prep-phone group' : 'ov-prep group'}>
      <span ref={ref} className="absolute inset-0 block">
        {w > 0 && (
          <>
            <span className="absolute left-0 inset-y-0 z-10 flex flex-col justify-center" style={{ width: w - r * 2 - 18 }}>
              {!phone && <Big text={t('places.prep')} max={26} min={12} lines={2} className="ov-name !leading-[1.1]" style={{ color: 'var(--ink-heading)' }} />}
              <span className={h < 180 && !phone ? 'mt-1.5 text-[13px] leading-snug' : 'mt-2 text-[14.5px] leading-snug'} style={{ color: 'var(--ink)' }}>{t('overview.prep.line')}</span>
              <span className="mt-2 inline-flex items-center gap-0.5 text-[14px] font-bold whitespace-nowrap" style={MARK}>{t('overview.prep.go')}<ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
            </span>
            <span className="absolute inset-0 overflow-hidden">
              <span className="ov-scope" style={{ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }}><span className="ov-beam" /></span>
              <Lines cx={cx} cy={cy} r={r} w={w} h={h} />
            </span>
            {[1, 0, 2].map((k, order) => {
              const id = heroes[order];
              const s = SHADOWS[k];
              return id ? (
                <span key={id} className="absolute" style={{ left: cx + s.x * r - tall * 0.4, top: h - tall - 7, width: tall * 0.8, height: tall }}>
                  <span className="ov-dark"><Figure heroId={id} w={640} wide={1.1} /></span>
                  <span className="ov-lit" style={{ animationDelay: `${s.at * 4 - 6}s` }}><Figure heroId={id} w={640} wide={1.1} /></span>
                </span>
              ) : null;
            })}
          </>
        )}
      </span>
    </To>
  );
}
