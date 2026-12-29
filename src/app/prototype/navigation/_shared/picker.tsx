'use client';

// The prototype's own picker: a small neutral tab in a corner that opens into the choices. It looks
// like a tool on purpose, not like any design. A design says which corner is free.

import { SlidersHorizontal, X } from 'lucide-react';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSeason } from './context';
import { useNav } from './nav';
import { DESIGN } from './choice';
import { FEATURES, STATES, TOURNAMENTS, USERS, type FeatureKey, type StateKey, type TournamentSlug, type UserKey } from './types';

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
interface Spot { corner: Corner; x: number; y: number }
/** A design's own choice in the picker (a variant, a switch): one row of buttons. */
export interface PickerOption { label: string; values: readonly { value: string; text: string }[]; value: string; pick: (value: string) => void }
type Register = (list: readonly PickerOption[]) => () => void;
const CornerContext = createContext<{ spot: Spot; set: (spot: Spot) => void; options: readonly PickerOption[]; register: Register } | null>(null);
const DEFAULT: Spot = { corner: 'bottom-right', x: 10, y: 10 };

export function PickerCornerProvider({ children }: { children: React.ReactNode }) {
  const [spot, set] = useState<Spot>(DEFAULT);
  const [groups, setGroups] = useState<readonly (readonly PickerOption[])[]>([]);
  const register = useCallback<Register>((list) => {
    setGroups((g) => [...g, list]);
    return () => setGroups((g) => g.filter((x) => x !== list));
  }, []);
  const options = useMemo(() => groups.flat(), [groups]);
  const value = useMemo(() => ({ spot, set, options, register }), [spot, options, register]);
  return <CornerContext.Provider value={value}>{children}</CornerContext.Provider>;
}

/** Adds a design's own rows to the picker while the part of the design that calls it is mounted. */
export function usePickerOptions(list: readonly PickerOption[]): void {
  const ctx = useContext(CornerContext);
  const register = ctx?.register;
  const latest = useRef(list);
  latest.current = list;
  const key = list.map((o) => `${o.label}=${o.value}:${o.values.map((x) => x.value + x.text).join(',')}`).join('|');
  useEffect(() => register?.(latest.current.map((o, i) => ({ ...o, pick: (v: string) => latest.current[i]?.pick(v) }))), [register, key]);
}

/**
 * One row of versions to choose from in the picker, kept in the address as `&x-<key>=N` from page to
 * page. Returns the chosen number, from 1; the first is the default and is not written.
 */
export function useVariant(key: string, label: string, names: readonly string[], chosen = 1): number {
  const nav = useNav();
  const n = Number(nav.query(`x-${key}`));
  const value = Number.isInteger(n) && n >= 1 && n <= names.length ? n : chosen;
  usePickerOptions([{
    label, value: String(value), values: names.map((text, i) => ({ value: String(i + 1), text: `${i + 1}. ${text}` })),
    pick: (v) => nav.setQuery({ [`x-${key}`]: v === String(chosen) ? null : v }),
  }]);
  return value;
}

/** Tells the picker which corner a design leaves free, and how far from the edges (its own bars' size). */
export function usePickerCorner(corner: Corner, x = 10, y = 10): void {
  const ctx = useContext(CornerContext);
  const set = ctx?.set;
  useEffect(() => { set?.({ corner, x, y }); return () => set?.(DEFAULT); }, [set, corner, x, y]);
}

const TOURNAMENT: Record<TournamentSlug, string> = { 'pdl-s2': 'PDL S2', wiosenna: 'Wiosenna', letnia: 'Letnia', pdl: 'PDL S1' };
const STATE: Record<StateKey, string> = { registration: 'Zapisy', season: 'Sezon', matchday: 'Dzień meczowy', playoffs: 'Playoffy', finished: 'Po turnieju' };
const USER: Record<UserKey, string> = { guest: 'Gość', player: 'Gracz', captain: 'Kapitan', caster: 'Caster', organizer: 'Organizator' };
const FEATURE: Record<FeatureKey, string> = { pickem: 'Pick’em', fantasy: 'Fantasy' };

function Row<T extends string | number>({ label, options, value, text, pick }: { label: string; options: readonly T[]; value: T; text: (o: T) => string; pick: (o: T) => void }) {
  return (
    <fieldset className="mt-3">
      <legend className="text-[11px] opacity-60 mb-1">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={o === value} onClick={() => pick(o)}
            className="min-w-8 px-2 py-1.5 text-xs leading-none border" style={o === value ? { background: '#fff', color: '#111', borderColor: '#fff' } : { borderColor: 'rgba(255,255,255,.25)' }}>
            {text(o)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const STORE = 'nav-prototype-picker';

export function Picker() {
  const { choice, choose } = useNav();
  const season = useSeason();
  const ctx = useContext(CornerContext);
  const { corner, x, y } = ctx?.spot ?? DEFAULT;
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setOpen(localStorage.getItem(STORE) === 'open'); } catch { /* no storage */ } }, []);
  const toggle = (to: boolean) => { setOpen(to); try { localStorage.setItem(STORE, to ? 'open' : 'closed'); } catch { /* no storage */ } };
  const [vertical, horizontal] = corner.split('-') as ['top' | 'bottom', 'left' | 'right'];
  const place: React.CSSProperties = { position: 'fixed', zIndex: 2147483000, [vertical]: `calc(${y}px + env(safe-area-inset-${vertical}, 0px))`, [horizontal]: x, fontFamily: 'ui-sans-serif, system-ui, sans-serif', color: '#fff' };
  const really = (f: FeatureKey) => (f === 'pickem' ? season.has.pickem : season.has.fantasy) && !choice.on.includes(f);

  if (!open) {
    return (
      <button type="button" aria-label="Wybór prototypu" onClick={() => toggle(true)} style={{ ...place, background: 'rgba(20,20,22,.82)', border: '1px solid rgba(255,255,255,.22)' }}
        className="h-8 px-2 flex items-center gap-1.5 text-xs tabular-nums opacity-70 hover:opacity-100 focus-visible:opacity-100">
        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden />{DESIGN}
      </button>
    );
  }
  return (
    <section aria-label="Wybór prototypu" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggle(false); } }}
      style={{ ...place, background: 'rgba(20,20,22,.96)', border: '1px solid rgba(255,255,255,.22)', maxHeight: 'calc(100dvh - 20px)' }} className="w-[min(20rem,calc(100vw-20px))] p-3 overflow-y-auto">
      <div className="flex items-center justify-end">
        <button type="button" aria-label="Zwiń" onClick={() => toggle(false)} className="p-1"><X className="w-4 h-4" aria-hidden /></button>
      </div>
      <Row label="Turniej" options={TOURNAMENTS} value={choice.t} text={(o) => TOURNAMENT[o]} pick={(t) => choose({ t })} />
      <Row label="Moment" options={STATES} value={choice.s} text={(o) => STATE[o]} pick={(s) => choose({ s })} />
      <Row label="Kto patrzy" options={USERS} value={choice.u} text={(o) => USER[o]} pick={(u) => choose({ u })} />
      {ctx?.options.map((o) => <Row key={o.label} label={o.label} options={o.values.map((x) => x.value)} value={o.value} text={(v) => o.values.find((x) => x.value === v)?.text ?? v} pick={o.pick} />)}
      <fieldset className="mt-3 flex gap-4">
        <legend className="text-[11px] opacity-60 mb-1">Włączone</legend>
        {FEATURES.map((f) => (
          <label key={f} className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={really(f) || choice.on.includes(f)} disabled={really(f)} onChange={(e) => choose({ on: e.target.checked ? [...choice.on, f] : choice.on.filter((o) => o !== f) })} />
            {FEATURE[f]}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
