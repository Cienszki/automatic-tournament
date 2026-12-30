'use client';

// The light over a road: with the pointer on a team, its matches and the one it can still come to
// stand out and the rest steps back; on a match, the matches its teams come from and go to. The
// keyboard stops at matches, and lights the roads of both their teams. The boxes themselves are drawn by the server and never again: this writes one short
// style sheet for what is lit now.

import { useScrollEdges } from '@/ui/scroll-edges';
import { useCallback, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from 'react';

interface Props {
  /** The drawing's own class, which the style sheet is limited to. */
  scope: string;
  /** By match: the matches that light up with it, itself among them. */
  near: Readonly<Record<string, readonly string[]>>;
  /** By team: the open matches it can still come to next. */
  next?: Readonly<Record<string, readonly string[]>>;
  className?: string;
  style?: CSSProperties;
  onMatch?: (id: string | null) => void;
  children: ReactNode;
}

type At = { teams: readonly string[] } | { match: string } | null;

const quote = (value: string) => `"${CSS.escape(value)}"`;
const all = (attribute: string, ids: readonly string[]) => ids.map((id) => `[data-${attribute}=${quote(id)}]`).join(',');
const matches = (ids: readonly string[]) => all('m', ids);

const AWAY = '{opacity:.38}';
const LINE_AWAY = '{opacity:.3}';
const LINE_OWN = '{--line:var(--mark);--thick:2.5px}';
const NEAR = '{--lift:20%;--edge:88%}';
const TEAM = '{background:color-mix(in srgb,var(--site-accent) 36%,transparent)}';
/** A beaten team's grey would be lost on its light. */
const NAME = '{color:var(--ink)}';

function litCss(scope: string, at: At, near: Props['near'], next: Props['next']): string | null {
  if (!at) return null;
  const s = `.${scope}`;
  if ('match' in at) {
    const ids = near[at.match];
    if (!ids) return null;
    const own = `[data-from=${quote(at.match)}],[data-to=${quote(at.match)}]`;
    return [
      `${s} .mb:not(${matches(ids)})${AWAY}`, `${s} .mb:is(${matches(ids)})${NEAR}`, `${s} .bk-bye${AWAY}`,
      `${s} .bk-line:not(${own})${LINE_AWAY}`, `${s} .bk-line:is(${own})${LINE_OWN}`,
    ].join('');
  }
  const team = all('team', at.teams);
  const won = `:is(${all('won', at.teams)})`;
  const open = at.teams.flatMap((id) => next?.[id] ?? []);
  return [
    `${s} .mb:not(:has(${team})${open.length ? `,${matches(open)}` : ''})${AWAY}`, `${s} .bk-bye${AWAY}`, `${s} .mb-side:is(${team})${TEAM}`, `${s} .mb-side:is(${team}) :is(.mb-name,.mb-score)${NAME}`,
    open.length ? `${s} .mb:is(${matches(open)})${NEAR}` : '',
    `${s} .bk-line:not(${won})${LINE_AWAY}`, `${s} .bk-line${won}${LINE_OWN}`,
  ].join('');
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The teams whose roads an element lights: its row's own, or with the keyboard on a match both of them. */
function teamsAt(el: Element, keyboard: boolean): string[] {
  const row = el.closest('.mb-side');
  const rows = row ? [row] : keyboard ? [...el.closest('[data-m]')?.querySelectorAll('.mb-side') ?? []] : [];
  return rows.flatMap((x) => (x as HTMLElement).dataset.team ?? []);
}

export function Lit({ scope, near, next, className = '', style, onMatch, children }: Props) {
  const [at, setAt] = useState<At>(null);
  const look = useCallback((e: PointerEvent | FocusEvent) => {
    const el = e.target as Element;
    // A click also moves the focus; what the pointer lights stays.
    if (e.type === 'focus' && !el.matches(':focus-visible')) return;
    const match = el.closest<HTMLElement>('[data-m]')?.dataset.m ?? null;
    // Only a drawing with roads of its own (the chart) keeps to matches; a bracket lights teams too.
    const teams = next ? teamsAt(el, e.type === 'focus') : [];
    onMatch?.(match);
    setAt((old) => {
      if (teams.length) return old && 'teams' in old && same(old.teams, teams) ? old : { teams };
      if (match) return old && 'match' in old && old.match === match ? old : { match };
      return null;
    });
  }, [next, onMatch]);
  const leave = useCallback(() => { setAt(null); onMatch?.(null); }, [onMatch]);
  const root = useRef<HTMLDivElement>(null);
  useScrollEdges(root);
  const css = litCss(scope, at, near, next);
  return (
    <div ref={root} className={`${scope} ${className}`} style={style} onPointerOver={(e) => { if (e.pointerType !== 'touch') look(e); }} onPointerLeave={leave} onFocus={look} onBlur={leave}>
      {css && <style>{css}</style>}
      {children}
    </div>
  );
}
