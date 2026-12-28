'use client';

// Drużyny's team selector, "Pasy" (WP-76, the owner's choice in WP-79; round 7 in WP-84): the band is
// the selector, one slanted stripe per team in its colour, fitting 1 to 32 teams. The chosen stripe
// widens into the team's header, drawn as the live site draws it (the dark base, the crest's own
// colours as a glow, the crest as a large faded mark). Every stripe is whole; a stripe shows its team's
// name where it fits and its tag where it does not. On a phone the same stripes are a row to swipe.
// How a change of team moves is the picker's "Zmiana drużyny" (`&swap`, teams.css).

import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLogoColor } from '@/components/teams-section/fit';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { standingOf } from '../../_shared/fixtures/teams';
import { PlaceLink, useNav, useReducedMotion } from '../../_shared/nav';
import { TeamCrest, useBox } from '../../_shared/pieces/basics';
import { TeamBackdrop, TeamHead } from '../../_shared/pieces/team';
import { usePickerOptions } from '../../_shared/picker';
import type { Team } from '../../_shared/season/world';
import { BAND_H, pasyLayout, shiftOf, shortName, type PasyLayout } from './pasy';
import { useCentered } from './Rows';
import { usePickerTeams } from './Selectors';
import './teams.css';

const PALETTE = ['#d64545', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#00a8a8', '#e2b93b', '#eb5ea8', '#56ccf2', '#6fcf97', '#bb6bd9', '#f25f5c'];

/** The team's colour read from its crest, else one from the palette by its place in the list. */
function useStripeColor(team: Team, i: number): string {
  return useLogoColor(team.logoUrl ?? undefined) ?? PALETTE[i % PALETTE.length];
}

/** A team that no longer plays (out of the tournament, banned) keeps its stripe, without its colour. */
const OUT_COLOR = '#565a63';
const useOut = (team: Team): boolean => !!standingOf(useSeason(), team)?.out;

// -- How a change of team moves ----------------------------------------------------------------------

export const SWAPS = ['slide', 'fade', 'wipe', 'push', 'crest'] as const;
export type Swap = (typeof SWAPS)[number];
const DEFAULT_SWAP: Swap = 'crest';
const EASE = 'cubic-bezier(.2, .8, .2, 1)';
const SLIDE_MS = 380;

/** The chosen way (`&swap`), the parameters a team's link keeps, and the picker's row. */
export function useSwap(): { swap: Swap; keep: Record<string, string> } {
  const nav = useNav();
  const t = useTranslations('v9');
  const asked = nav.query('swap');
  const swap: Swap = (SWAPS as readonly string[]).includes(asked ?? '') ? (asked as Swap) : DEFAULT_SWAP;
  const fill = nav.query('fill');
  const keep = useMemo(() => ({ ...(asked ? { swap: asked } : {}), ...(fill ? { fill } : {}) }), [asked, fill]);
  const options = useMemo(() => [{
    label: t('teams.swap'), value: swap,
    values: SWAPS.map((value) => ({ value, text: t(`teams.swaps.${value}`) })),
    pick: (v: string) => nav.setQuery({ swap: v === DEFAULT_SWAP ? null : v }),
  }], [swap, nav, t]);
  usePickerOptions(options);
  return { swap, keep };
}

// The crest that was clicked, for the crest's flight into the header ("Herb").
let flight: { key: string; rect: DOMRect; at: number } | null = null;

// -- The band ---------------------------------------------------------------------------------------

/** The chosen stripe's header: the live site's backdrop, the crest and the words, upright in the slanted stripe. */
function StripePanel({ team, layout, swap, dir }: { team: Team; layout: PasyLayout; swap: Swap; dir: number }) {
  const color = useLogoColor(team.logoUrl ?? undefined);
  const width = layout.wide + 2 * layout.lean;
  const crest = Math.round(Math.max(96, Math.min(170, layout.wide * 0.16)));
  const left = layout.inset + layout.lean;
  const out = useOut(team);
  return (
    <span className="v9-pasy-panel" data-swap={swap} style={{ left: -layout.lean, width, paddingLeft: left, paddingRight: layout.lean + 16, ['--v9-dir' as string]: dir, ['--team' as string]: color ?? 'var(--accent)' }}>
        <span className="v9-pasy-bd"><TeamBackdrop team={team} grey={out} glow={`${Math.round(((left + crest / 2) / width) * 100)}% 50%`} /></span>
        <span className="v9-pasy-words" style={{ gap: layout.wide < 820 ? 24 : 36 }}>
          <span className="v9-swap-in v9-swap-crest shrink-0" data-pasy-crest="">
            <TeamCrest team={team} size={crest} className={cn('drop-shadow-[0_10px_30px_rgba(0,0,0,.6)]', out && 'grayscale')} />
          </span>
          <span className="v9-swap-in min-w-0 flex-1 block"><TeamHead team={team} size={layout.wide < 820 ? 'compact' : 'wide'} /></span>
        </span>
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
  const top = (BAND_H - 16 - layout.crest - 12) / 2 + 6;
  return (
    <>
      <span ref={measure} aria-hidden className="v9-pasy-measure" style={{ fontSize: layout.font }}>{team.name}</span>
      <span aria-hidden className="v9-pasy-name" style={{ top, fontSize: layout.font, maxWidth: layout.nameRoom }}>{fits ? team.name : shortName(team.name, team.tag)}</span>
    </>
  );
}

function Stripe({ team, i, k, on, layout, measured, swap, dir, keep, refOf, n }: {
  team: Team; i: number; k: string; on: boolean; layout: PasyLayout; measured: boolean; swap: Swap; dir: number; keep: Record<string, string>;
  refOf: (k: string, el: HTMLElement | null) => void; n: number;
}) {
  const own = useStripeColor(team, i);
  const out = useOut(team);
  const color = out ? OUT_COLOR : own;
  const style = { ['--c' as string]: color, ...(measured ? { width: on ? layout.wide : layout.narrow } : { flexGrow: on ? 1.1 * Math.max(1, n - 1) : 1 }) };
  const inside = (
    <>
      <span aria-hidden className="v9-pasy-bg" />
      <span className="v9-pasy-clip">
        {!on && measured && <StripeName team={team} layout={layout} />}
        <span aria-hidden className="v9-pasy-crest"><TeamCrest team={team} size={layout.crest} className={cn(out && 'v9-pasy-out')} /></span>
        {on && <StripePanel team={team} layout={layout} swap={swap} dir={dir} />}
      </span>
    </>
  );
  // The chosen stripe is the team's header, not a link: it holds the captain's copy button.
  if (on) return <div ref={(el) => refOf(k, el)} aria-current="page" className="v9-pasy-stripe" style={style}>{inside}</div>;
  return (
    <PlaceLink ref={(el) => refOf(k, el)} to={team.place} query={keep} aria-current={undefined} aria-label={team.name} title={team.name} data-v9-own-motion="" className="v9-pasy-stripe" style={style}
      onClick={(e) => { const c = e.currentTarget.querySelector('.v9-pasy-crest'); flight = c ? { key: k, rect: c.getBoundingClientRect(), at: performance.now() } : null; }}>
      {inside}
    </PlaceLink>
  );
}

/** Drużyny on a computer: the band of stripes; the chosen one is the team's header. */
export function TeamStripes({ team, swap, keep }: { team: Team; swap: Swap; keep: Record<string, string> }) {
  const teams = usePickerTeams();
  const reduced = useReducedMotion();
  const [ref, box] = useBox<HTMLElement>();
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
      if (bg && k === from) bg.animate([{ transform: `scaleX(${layout.wide / layout.narrow})` }, { transform: 'scaleX(1)' }], timing);
    });
    // Herb: the crest flies from the stripe that was clicked into the header.
    const was = flight;
    flight = null;
    if (swap !== 'crest' || !was || performance.now() - was.at > 1000) return;
    const crest = els.current.get(teams[chosen].key)?.querySelector<HTMLElement>('[data-pasy-crest]');
    if (!crest) return;
    const to = crest.getBoundingClientRect();
    const zoom = to.width / (crest.offsetWidth || to.width);
    const scale = was.rect.width / to.width;
    const tx = (was.rect.left + was.rect.width / 2 - (to.left + to.width / 2)) / zoom;
    const ty = (was.rect.top + was.rect.height / 2 - (to.top + to.height / 2)) / zoom;
    crest.animate([{ transform: `translate(${tx}px, ${ty}px) scale(${scale})` }, { transform: 'none' }], { duration: SLIDE_MS + 40, easing: EASE });
  }, [chosen, layout, measured, reduced, swap, teams]);

  return (
    <section ref={ref} aria-label="Drużyny" className="v9-pasy" style={{ height: BAND_H }}>
      <div className="v9-pasy-row" data-measured={measured ? '' : undefined} style={{ paddingInline: layout.pad, gap: 3 }}>
        {teams.map(({ team: x, key }, i) => (
          <Stripe key={key} team={x} i={i} k={key} on={key === chosenKey} layout={layout} measured={measured} swap={swap} dir={dir} keep={keep} refOf={refOf} n={teams.length} />
        ))}
      </div>
    </section>
  );
}

// -- The phone ---------------------------------------------------------------------------------------

function PhoneStripe({ team, i, k, on, keep }: { team: Team; i: number; k: string; on: boolean; keep: Record<string, string> }) {
  const own = useStripeColor(team, i);
  const out = useOut(team);
  const color = out ? OUT_COLOR : own;
  return (
    <PlaceLink to={team.place} query={keep} aria-current={on ? 'page' : undefined} aria-label={team.name} title={team.name} data-v9-own-motion="" data-key={k} style={{ ['--c' as string]: color }}>
      <span aria-hidden><TeamCrest team={team} size={34} className={cn(out && 'v9-pasy-out')} /><span className="v9-pasy-phone-tag">{team.name.length <= 7 ? team.name : shortName(team.name, team.tag)}</span></span>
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
      {teams.map(({ team: x, key }, i) => <PhoneStripe key={key} team={x} i={i} k={key} on={key === chosenKey} keep={keep} />)}
    </nav>
  );
}
