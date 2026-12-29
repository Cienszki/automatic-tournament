'use client';

// The light over a road: with the pointer (or the keyboard) on a team, its matches and the one it
// can still come to stand out and the rest steps back; on a match, the matches its teams come from
// and go to. The boxes themselves are drawn by the server and never again: this writes one short
// style sheet for what is lit now.

import { useCallback, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from 'react';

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

type At = { team: string } | { match: string } | null;

const quote = (value: string) => `"${CSS.escape(value)}"`;
const matches = (ids: readonly string[]) => ids.map((id) => `[data-m=${quote(id)}]`).join(',');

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
  const team = `[data-team=${quote(at.team)}]`;
  const won = `[data-won=${quote(at.team)}]`;
  const open = next?.[at.team] ?? [];
  return [
    `${s} .mb:not(:has(${team})${open.length ? `,${matches(open)}` : ''})${AWAY}`, `${s} .bk-bye${AWAY}`, `${s} .mb-side${team}${TEAM}`, `${s} .mb-side${team} :is(.mb-name,.mb-score)${NAME}`,
    open.length ? `${s} .mb:is(${matches(open)})${NEAR}` : '',
    `${s} .bk-line:not(${won})${LINE_AWAY}`, `${s} .bk-line${won}${LINE_OWN}`,
  ].join('');
}

export function Lit({ scope, near, next, className = '', style, onMatch, children }: Props) {
  const [at, setAt] = useState<At>(null);
  const look = useCallback((e: PointerEvent | FocusEvent) => {
    const el = e.target as Element;
    const match = el.closest<HTMLElement>('[data-m]')?.dataset.m ?? null;
    // Only a drawing with roads of its own (the chart) keeps to matches; a bracket lights teams too.
    const team = next && e.type !== 'focus' ? el.closest<HTMLElement>('[data-team]')?.dataset.team ?? null : null;
    onMatch?.(match);
    setAt((old) => {
      if (team) return old && 'team' in old && old.team === team ? old : { team };
      if (match) return old && 'match' in old && old.match === match ? old : { match };
      return null;
    });
  }, [next, onMatch]);
  const leave = useCallback(() => { setAt(null); onMatch?.(null); }, [onMatch]);
  const css = litCss(scope, at, near, next);
  return (
    <div className={`${scope} ${className}`} style={style} onPointerOver={(e) => { if (e.pointerType !== 'touch') look(e); }} onPointerLeave={leave} onFocus={look} onBlur={leave}>
      {css && <style>{css}</style>}
      {children}
    </div>
  );
}
