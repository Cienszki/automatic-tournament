'use client';

// Drużyny's team selector, "Pasy" (WP-76, the owner's choice in WP-79; round 8 in WP-90): the band is
// the selector, one slanted stripe per team in its colour, fitting 1 to 32 teams. A team's crest fills
// the foot of its stripe, cut by the slant (crestTile.tsx); the chosen stripe widens into the team's
// header and its crest grows from the foot to the band's full height, in the same shape. A stripe shows
// its team's name where it fits and its tag where it does not. On a phone the stripes are a row to swipe.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { crestSrc, teamColor } from '../../_shared/fixtures/crests';
import { standingOf } from '../../_shared/fixtures/teams';
import { PlaceLink, useNav, useReducedMotion } from '../../_shared/nav';
import { CrestFill } from '../../_shared/pieces/crestTile';
import { TeamBackdrop, TeamHead } from '../../_shared/pieces/team';
import type { Team } from '../../_shared/season/world';
import { BAND_H, pasyLayout, shiftOf, shortName, type PasyLayout } from './pasy';
import { useCentered } from './Rows';
import { usePickerTeams } from './Selectors';
import './teams.css';

/** A team that no longer plays (out of the tournament, banned) keeps its stripe, without its colour. */
const OUT_COLOR = '#565a63';
const useOut = (team: Team): boolean => !!standingOf(useSeason(), team)?.out;

/** The crests already in the browser: a second visit shows the page at once. */
const loaded = new Set<string>();
/**
 * False until the fonts and every crest of the selector are ready (at most 1.6 s): the page then appears
 * whole, and nothing in it is measured again or comes in later.
 */
export function useCrestsReady(): boolean {
  const teams = usePickerTeams();
  const urls = useMemo(() => [...new Set(teams.flatMap(({ team }) => (team.logoUrl ? [crestSrc(team.logoUrl)] : [])))], [teams]);
  const key = urls.join();
  const [ready, setReady] = useState(() => urls.length > 0 && urls.every((u) => loaded.has(u)));
  useLayoutEffect(() => {
    let on = true;
    const done = () => { if (on) setReady(true); };
    const late = window.setTimeout(done, 1600);
    const pics = key.split(',').filter(Boolean).map((u) => { const i = new Image(); i.src = u; return i.decode().then(() => { loaded.add(u); }, () => {}); });
    void Promise.all([document.fonts?.ready, ...pics]).then(done);
    return () => { on = false; window.clearTimeout(late); };
  }, [key]);
  // The large crests, one after another once the page stands, so the next team opens sharp.
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => { for (const { team } of teams) if (team.logoUrl) new Image().src = crestSrc(team.logoUrl, true); }, 1200);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per set of crests
  }, [ready, key]);
  return ready;
}

// -- How a change of team moves ----------------------------------------------------------------------

export const SWAPS = ['slide', 'fade', 'wipe', 'push', 'crest'] as const;
export type Swap = (typeof SWAPS)[number];
const DEFAULT_SWAP: Swap = 'crest';
const EASE = 'cubic-bezier(.2, .8, .2, 1)';
const SLIDE_MS = 380;

/** The chosen way (`&swap`), the parameters a team's link keeps. */
export function useSwap(): { swap: Swap; keep: Record<string, string> } {
  const nav = useNav();
  const asked = nav.query('swap');
  const swap: Swap = (SWAPS as readonly string[]).includes(asked ?? '') ? (asked as Swap) : DEFAULT_SWAP;
  const fill = nav.query('fill');
  const keep = useMemo(() => ({ ...(asked ? { swap: asked } : {}), ...(fill ? { fill } : {}) }), [asked, fill]);
  return { swap, keep };
}

// -- The band ---------------------------------------------------------------------------------------

/** The chosen stripe's header: the live site's backdrop and the words, upright beside the crest. */
function StripePanel({ team, layout, swap, dir }: { team: Team; layout: PasyLayout; swap: Swap; dir: number }) {
  const width = layout.wide + 2 * layout.lean;
  const small = layout.wide < 820;
  const out = useOut(team);
  return (
    <span className="v9-pasy-panel" data-swap={swap} style={{ left: -layout.lean, width, paddingLeft: layout.lean + layout.tile + (small ? 44 : 60), paddingRight: layout.lean + 16, ['--v9-dir' as string]: dir }}>
      <span className="v9-pasy-bd"><TeamBackdrop team={team} grey={out} glow="22% 50%" /></span>
      <span className="v9-pasy-words"><span className="v9-swap-in min-w-0 flex-1 block"><TeamHead team={team} size={small ? 'compact' : 'wide'} /></span></span>
    </span>
  );
}

/** A stripe's name along it, or its tag when the name is longer than the stripe. */
function StripeName({ team, layout }: { team: Team; layout: PasyLayout }) {
  const measure = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const el = measure.current;
    if (el) setFits(el.offsetWidth <= layout.nameRoom);
  }, [team.name, layout.nameRoom, layout.font]);
  const top = (BAND_H - layout.foot) / 2;
  return (
    <>
      <span ref={measure} aria-hidden className="v9-pasy-measure" style={{ fontSize: layout.font }}>{team.name}</span>
      <span aria-hidden className="v9-pasy-name" style={{ top, fontSize: layout.font, maxWidth: layout.nameRoom }}>{fits ? team.name : shortName(team.name, team.tag)}</span>
    </>
  );
}

function Stripe({ team, k, on, layout, measured, swap, dir, keep, refOf, n }: {
  team: Team; k: string; on: boolean; layout: PasyLayout; measured: boolean; swap: Swap; dir: number; keep: Record<string, string>;
  refOf: (k: string, el: HTMLElement | null) => void; n: number;
}) {
  const out = useOut(team);
  const own = teamColor(team);
  const style = { ['--c' as string]: out ? OUT_COLOR : own, ['--team' as string]: own, ...(measured ? { width: on ? layout.wide : layout.narrow } : { flexGrow: on ? 1.1 * Math.max(1, n - 1) : 1 }) };
  const inside = (
    <>
      <span aria-hidden className="v9-pasy-bg" />
      <span className="v9-pasy-clip">
        {!on && measured && <StripeName team={team} layout={layout} />}
        {on && <StripePanel team={team} layout={layout} swap={swap} dir={dir} />}
        {measured && <span aria-hidden className={cn('v9-pasy-crest', out && 'v9-pasy-out')} style={on ? { width: layout.tile, height: BAND_H } : { width: layout.narrow, height: layout.foot }}>
          <CrestFill team={team} w={on ? layout.tile : layout.narrow} h={on ? BAND_H : layout.foot} big={on} />
        </span>}
      </span>
    </>
  );
  // The chosen stripe is the team's header, not a link: it holds the captain's copy button.
  if (on) return <div ref={(el) => refOf(k, el)} aria-current="page" className="v9-pasy-stripe" style={style}>{inside}</div>;
  return (
    <PlaceLink ref={(el) => refOf(k, el)} to={team.place} query={keep} aria-current={undefined} aria-label={team.name} title={team.name} data-v9-own-motion="" className="v9-pasy-stripe" style={style}>
      {inside}
    </PlaceLink>
  );
}

/** The band's width, known before the first paint. */
function useBandWidth(): [React.RefObject<HTMLElement>, { w: number }] {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(el.clientWidth);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, { w }];
}

/** Drużyny on a computer: the band of stripes; the chosen one is the team's header. */
export function TeamStripes({ team, swap, keep }: { team: Team; swap: Swap; keep: Record<string, string> }) {
  const teams = usePickerTeams();
  const reduced = useReducedMotion();
  const [ref, box] = useBandWidth();
  const chosenKey = teams.find((x) => x.team.id === team.id)?.key;
  const chosen = Math.max(0, teams.findIndex((x) => x.key === chosenKey));
  const layout = useMemo(() => pasyLayout(box.w || 1848, teams.length, chosen), [box.w, teams.length, chosen]);
  const measured = box.w > 0;
  const els = useRef(new Map<string, HTMLElement>());
  const refOf = useRef((k: string, el: HTMLElement | null) => { if (el) els.current.set(k, el); else els.current.delete(k); }).current;
  const last = useRef(chosen);
  const dir = chosen >= last.current ? 1 : -1;

  // The stripes slide from where they were (FLIP: their old place is known from the geometry), and the
  // chosen and the last chosen stripe's colour stretches or shrinks to its new width.
  useLayoutEffect(() => {
    const from = last.current;
    last.current = chosen;
    if (from === chosen || reduced || !measured || swap === 'fade' || swap === 'wipe') return;
    const timing = { duration: SLIDE_MS, easing: EASE };
    teams.forEach(({ key }, k) => {
      const el = els.current.get(key);
      if (!el) return;
      const dx = shiftOf(layout, k, from, chosen);
      if (dx) el.animate([{ transform: `translateX(${dx}px) skewX(-16deg)` }, { transform: 'skewX(-16deg)' }], timing);
      const bg = el.querySelector<HTMLElement>('.v9-pasy-bg');
      if (bg && k === chosen) bg.animate([{ transform: `scaleX(${layout.narrow / layout.wide})` }, { transform: 'scaleX(1)' }], timing);
      if (bg && k === from) bg.animate([{ transform: `scaleX(${layout.wide / layout.narrow})`, filter: 'brightness(.3)' }, { transform: 'scaleX(1)', filter: 'none' }], timing);
    });
    // Herb: the crest grows out of its stripe's foot, and the last one goes back into its own.
    if (swap !== 'crest') return;
    const crestOf = (k: number) => els.current.get(teams[k]?.key ?? '')?.querySelector<HTMLElement>('.v9-pasy-crest');
    crestOf(chosen)?.animate([{ transform: `scale(${layout.narrow / layout.tile})` }, { transform: 'none' }], timing);
    crestOf(from)?.animate([{ transform: `scale(${layout.tile / layout.narrow})` }, { transform: 'none' }], timing);
  }, [chosen, layout, measured, reduced, swap, teams]);

  return (
    <section ref={ref} aria-label="Drużyny" className="v9-pasy" style={{ height: BAND_H }}>
      <div className="v9-pasy-row" data-measured={measured ? '' : undefined} style={{ paddingInline: layout.pad, gap: 3 }}>
        {teams.map(({ team: x, key }) => (
          <Stripe key={key} team={x} k={key} on={key === chosenKey} layout={layout} measured={measured} swap={swap} dir={dir} keep={keep} refOf={refOf} n={teams.length} />
        ))}
      </div>
    </section>
  );
}

// -- The phone ---------------------------------------------------------------------------------------

/** The phone's stripe: its crest's space, and the name or tag under it. */
const PHONE = { w: 62, h: 60 };
function PhoneStripe({ team, k, on, keep }: { team: Team; k: string; on: boolean; keep: Record<string, string> }) {
  const out = useOut(team);
  return (
    <PlaceLink to={team.place} query={keep} aria-current={on ? 'page' : undefined} aria-label={team.name} title={team.name} data-v9-own-motion="" data-key={k} style={{ ['--c' as string]: out ? OUT_COLOR : teamColor(team) }}>
      <span aria-hidden className={cn('v9-pasy-phone-crest', out && 'v9-pasy-out')}><CrestFill team={team} {...PHONE} /></span>
      <span aria-hidden className="v9-pasy-phone-tag">{team.name.length <= 7 ? team.name : shortName(team.name, team.tag)}</span>
    </PlaceLink>
  );
}

/** On a phone: the same stripes in a row to swipe, the chosen one kept in the middle; the header follows below. */
export function PhoneStripes({ team, keep }: { team: Team; keep: Record<string, string> }) {
  const teams = usePickerTeams();
  const strip = useRef<HTMLDivElement>(null);
  const chosenKey = teams.find((x) => x.team.id === team.id)?.key ?? '';
  useCentered(strip, chosenKey);
  return (
    <nav aria-label="Drużyny" ref={strip} className="v9-pasy-phone" data-v9-pasy-phone="">
      {teams.map(({ team: x, key }) => <PhoneStripe key={key} team={x} k={key} on={key === chosenKey} keep={keep} />)}
    </nav>
  );
}
